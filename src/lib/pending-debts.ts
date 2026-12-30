import { createClient } from "@/lib/supabase/server";
import {
  buildExpenseParticipants,
  calculateSettlements,
  getExpensePayerKey,
  getSplitParticipantKey,
  memberKey,
  type EventExpenseItem,
  type ExpenseSplitItem,
  type ProfileWithPix,
} from "@/lib/expenses";

export type PendingDebtItem = {
  eventId: string;
  eventTitle: string;
  eventType: "role" | "trip";
  fromKey: string;
  fromUserId: string | null;
  fromLabel: string;
  fromAvatarUrl: string | null;
  fromIsGuest: boolean;
  toKey: string;
  toUserId: string | null;
  toLabel: string;
  toAvatarUrl: string | null;
  toPixKey: string | null;
  amountCents: number;
  lastRemindedAt: string | null;
};

export type PendingDebtsSummary = {
  iOwe: PendingDebtItem[];
  owedToMe: PendingDebtItem[];
  totalIOweCents: number;
  totalOwedToMeCents: number;
  oweEventsCount: number;
  receiveEventsCount: number;
};

export async function getUserPendingDebts(
  userId: string
): Promise<PendingDebtsSummary> {
  const supabase = await createClient();

  const [
    { data: rawExpenses },
    { data: rawSplits },
    { data: rawEvents },
    { data: rawProfiles },
  ] = await Promise.all([
    supabase
      .from("event_expenses")
      .select(
        "id, event_id, paid_by, paid_by_guest_name, title, amount_cents, created_by, created_at"
      ),
    supabase
      .from("event_expense_splits")
      .select(
        "id, expense_id, user_id, guest_name, share_cents, settled, settled_at, last_reminded_at"
      )
      .eq("settled", false),
    supabase.from("events").select("id, title, event_type"),
    supabase.from("profiles").select("id, name, nickname, avatar_url, pix_key"),
  ]);

  const empty: PendingDebtsSummary = {
    iOwe: [],
    owedToMe: [],
    totalIOweCents: 0,
    totalOwedToMeCents: 0,
    oweEventsCount: 0,
    receiveEventsCount: 0,
  };

  if (!rawExpenses || rawExpenses.length === 0 || !rawSplits || rawSplits.length === 0) {
    return empty;
  }

  const profiles: ProfileWithPix[] = (rawProfiles ?? []).map((p) => ({
    id: p.id as string,
    name: p.name as string,
    nickname: p.nickname as string,
    avatar_url: (p.avatar_url as string | null) ?? null,
    pix_key: (p.pix_key as string | null) ?? null,
  }));

  const eventMap = new Map<
    string,
    { id: string; title: string; event_type: "role" | "trip" }
  >();
  for (const ev of rawEvents ?? []) {
    eventMap.set(ev.id as string, {
      id: ev.id as string,
      title: ev.title as string,
      event_type: (ev.event_type as "role" | "trip") ?? "role",
    });
  }

  const splitsByExpense = new Map<string, ExpenseSplitItem[]>();
  for (const s of rawSplits) {
    const expId = s.expense_id as string;
    const item: ExpenseSplitItem = {
      id: s.id as string,
      expense_id: expId,
      user_id: (s.user_id as string | null) ?? null,
      guest_name: (s.guest_name as string | null) ?? null,
      share_cents: Number(s.share_cents ?? 0),
      settled: Boolean(s.settled),
      settled_at: (s.settled_at as string | null) ?? null,
      last_reminded_at: (s.last_reminded_at as string | null) ?? null,
    };
    const arr = splitsByExpense.get(expId) ?? [];
    arr.push(item);
    splitsByExpense.set(expId, arr);
  }

  const expensesByEvent = new Map<string, EventExpenseItem[]>();
  for (const e of rawExpenses) {
    const expId = e.id as string;
    const splits = splitsByExpense.get(expId);
    if (!splits || splits.length === 0) continue;

    const eventId = e.event_id as string;
    const arr = expensesByEvent.get(eventId) ?? [];
    arr.push({
      id: expId,
      event_id: eventId,
      paid_by: (e.paid_by as string | null) ?? null,
      paid_by_guest_name: (e.paid_by_guest_name as string | null) ?? null,
      title: e.title as string,
      amount_cents: Number(e.amount_cents ?? 0),
      created_by: e.created_by as string,
      created_at: e.created_at as string,
      splits,
    });
    expensesByEvent.set(eventId, arr);
  }

  const myKey = memberKey(userId);
  const iOwe: PendingDebtItem[] = [];
  const owedToMe: PendingDebtItem[] = [];

  for (const [eventId, eventExpenses] of expensesByEvent.entries()) {
    const ev = eventMap.get(eventId);
    if (!ev) continue;

    const guestNames = new Set<string>();
    const latestReminderByPair = new Map<string, string>();

    for (const exp of eventExpenses) {
      if (exp.paid_by_guest_name) guestNames.add(exp.paid_by_guest_name);
      const payerKey = getExpensePayerKey(exp);

      for (const s of exp.splits) {
        if (s.guest_name) guestNames.add(s.guest_name);
        if (s.last_reminded_at) {
          const debtorKey = getSplitParticipantKey(s);
          const pairKey = `${debtorKey}->${payerKey}`;
          const prev = latestReminderByPair.get(pairKey);
          if (!prev || s.last_reminded_at > prev) {
            latestReminderByPair.set(pairKey, s.last_reminded_at);
          }
        }
      }
    }

    const participants = buildExpenseParticipants(
      profiles,
      Array.from(guestNames)
    );
    const settlements = calculateSettlements(eventExpenses, participants);

    for (const t of settlements) {
      const pairKey = `${t.from.key}->${t.to.key}`;
      const item: PendingDebtItem = {
        eventId: ev.id,
        eventTitle: ev.title,
        eventType: ev.event_type,
        fromKey: t.from.key,
        fromUserId: t.from.userId,
        fromLabel: t.from.label,
        fromAvatarUrl: t.from.avatarUrl,
        fromIsGuest: t.from.isGuest,
        toKey: t.to.key,
        toUserId: t.to.userId,
        toLabel: t.to.label,
        toAvatarUrl: t.to.avatarUrl,
        toPixKey: t.toPixKey,
        amountCents: t.amountCents,
        lastRemindedAt: latestReminderByPair.get(pairKey) ?? null,
      };

      if (t.from.key === myKey) {
        iOwe.push(item);
      } else if (t.to.key === myKey) {
        owedToMe.push(item);
      }
    }
  }

  return {
    iOwe,
    owedToMe,
    totalIOweCents: iOwe.reduce((acc, i) => acc + i.amountCents, 0),
    totalOwedToMeCents: owedToMe.reduce((acc, i) => acc + i.amountCents, 0),
    oweEventsCount: new Set(iOwe.map((i) => i.eventId)).size,
    receiveEventsCount: new Set(owedToMe.map((i) => i.eventId)).size,
  };
}
