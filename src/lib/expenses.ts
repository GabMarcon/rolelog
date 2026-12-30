import type { ProfileSummary } from "@/lib/events";

export type ProfileWithPix = ProfileSummary & {
  pix_key: string | null;
};

export type ExpenseParticipant = {
  key: string; // "member:<uuid>" | "guest:<name>"
  isGuest: boolean;
  userId: string | null;
  guestName: string | null;
  label: string;
  avatarUrl: string | null;
  pixKey: string | null;
};

export type ExpenseSplitItem = {
  id: string;
  expense_id: string;
  user_id: string | null;
  guest_name: string | null;
  share_cents: number;
  settled: boolean;
  settled_at: string | null;
  last_reminded_at?: string | null;
};

export const REMINDER_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function isRemindedWithin24h(
  lastRemindedAt: string | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!lastRemindedAt) return false;
  const ts = new Date(lastRemindedAt).getTime();
  if (!Number.isFinite(ts)) return false;
  return nowMs - ts < REMINDER_COOLDOWN_MS;
}

export type EventExpenseItem = {
  id: string;
  event_id: string;
  paid_by: string | null;
  paid_by_guest_name: string | null;
  title: string;
  amount_cents: number;
  created_by: string;
  created_at: string;
  splits: ExpenseSplitItem[];
};

export type SettlementTransfer = {
  from: ExpenseParticipant;
  to: ExpenseParticipant;
  amountCents: number;
  toPixKey: string | null;
};

export function memberKey(userId: string): string {
  return `member:${userId}`;
}

export function guestKey(guestName: string): string {
  return `guest:${guestName.trim()}`;
}

export function getExpensePayerKey(expense: {
  paid_by: string | null;
  paid_by_guest_name: string | null;
}): string {
  if (expense.paid_by) return memberKey(expense.paid_by);
  return guestKey(expense.paid_by_guest_name ?? "Convidado");
}

export function getSplitParticipantKey(split: {
  user_id: string | null;
  guest_name: string | null;
}): string {
  if (split.user_id) return memberKey(split.user_id);
  return guestKey(split.guest_name ?? "Convidado");
}

export function parseParticipantKey(key: string): {
  userId: string | null;
  guestName: string | null;
} {
  if (key.startsWith("member:")) {
    return { userId: key.slice(7).trim() || null, guestName: null };
  }
  if (key.startsWith("guest:")) {
    return { userId: null, guestName: key.slice(6).trim() || null };
  }
  return { userId: key.trim() || null, guestName: null };
}

export function buildExpenseParticipants(
  profiles: ProfileWithPix[],
  guestNames: string[]
): ExpenseParticipant[] {
  const members: ExpenseParticipant[] = profiles.map((p) => ({
    key: memberKey(p.id),
    isGuest: false,
    userId: p.id,
    guestName: null,
    label: p.nickname || p.name,
    avatarUrl: p.avatar_url,
    pixKey: p.pix_key,
  }));

  const uniqueGuests = Array.from(
    new Set(guestNames.map((g) => g.trim()).filter(Boolean))
  );

  const guests: ExpenseParticipant[] = uniqueGuests.map((name) => ({
    key: guestKey(name),
    isGuest: true,
    userId: null,
    guestName: name,
    label: name,
    avatarUrl: null,
    pixKey: null,
  }));

  return [...members, ...guests];
}

export function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

/**
 * Divide `amountCents` igualmente entre `participantKeys`, distribuindo
 * eventuais centavos de resto nos primeiros participantes para que
 * a soma das parcelas seja exatamente igual a `amountCents`.
 */
export function splitAmountEqually(
  amountCents: number,
  participantKeys: string[]
): Array<{ key: string; shareCents: number }> {
  const uniqueKeys = Array.from(new Set(participantKeys.filter(Boolean)));
  const count = uniqueKeys.length;
  if (count === 0 || amountCents <= 0) return [];

  const base = Math.floor(amountCents / count);
  const remainder = amountCents % count;

  return uniqueKeys.map((key, index) => ({
    key,
    shareCents: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Algoritmo guloso de simplificação de dívidas (devedores -> credores).
 * Suporta tanto membros (`member:<uuid>`) quanto convidados (`guest:<name>`).
 */
export function calculateSettlements(
  expenses: EventExpenseItem[],
  participants: ExpenseParticipant[]
): SettlementTransfer[] {
  const participantMap = new Map<string, ExpenseParticipant>(
    participants.map((p) => [p.key, p])
  );

  const balances = new Map<string, number>();

  for (const expense of expenses) {
    const payerKey = getExpensePayerKey(expense);
    for (const split of expense.splits) {
      if (split.settled) continue;
      if (split.share_cents <= 0) continue;

      const splitKey = getSplitParticipantKey(split);
      if (splitKey === payerKey) continue;

      balances.set(payerKey, (balances.get(payerKey) ?? 0) + split.share_cents);
      balances.set(splitKey, (balances.get(splitKey) ?? 0) - split.share_cents);
    }
  }

  const debtors: Array<{ key: string; amount: number }> = [];
  const creditors: Array<{ key: string; amount: number }> = [];

  for (const [key, balance] of balances.entries()) {
    if (balance < 0) debtors.push({ key, amount: -balance });
    else if (balance > 0) creditors.push({ key, amount: balance });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const resolveParticipant = (key: string): ExpenseParticipant => {
    const found = participantMap.get(key);
    if (found) return found;
    const parsed = parseParticipantKey(key);
    return {
      key,
      isGuest: Boolean(parsed.guestName),
      userId: parsed.userId,
      guestName: parsed.guestName,
      label: parsed.guestName ?? "Membro",
      avatarUrl: null,
      pixKey: null,
    };
  };

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmount = Math.min(debtor.amount, creditor.amount);

    if (transferAmount > 0) {
      const from = resolveParticipant(debtor.key);
      const to = resolveParticipant(creditor.key);

      transfers.push({
        from,
        to,
        amountCents: transferAmount,
        toPixKey: to.pixKey,
      });
    }

    debtor.amount -= transferAmount;
    creditor.amount -= transferAmount;

    if (debtor.amount === 0) i++;
    if (creditor.amount === 0) j++;
  }

  return transfers;
}
