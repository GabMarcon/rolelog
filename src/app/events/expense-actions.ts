"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  formatBRL,
  memberKey,
  parseParticipantKey,
  splitAmountEqually,
} from "@/lib/expenses";
import { sendPushToGroup } from "@/lib/push";

export async function createExpenseAction(payload: {
  eventId: string;
  title: string;
  amountCents: number;
  paidByKey: string;
  participantKeys: string[];
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const title = payload.title.trim();
  const amountCents = Math.round(Number(payload.amountCents));
  const payerKey = payload.paidByKey.trim() || memberKey(user.id);
  const payer = parseParticipantKey(payerKey);
  const splits = splitAmountEqually(amountCents, payload.participantKeys);

  if (!title) {
    return { error: "Informe a descrição do gasto." };
  }
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return { error: "Informe um valor maior que zero." };
  }
  if (splits.length === 0) {
    return { error: "Selecione pelo menos 1 participante para o rateio." };
  }

  const { data: expense, error: expErr } = await supabase
    .from("event_expenses")
    .insert({
      event_id: payload.eventId,
      paid_by: payer.userId,
      paid_by_guest_name: payer.guestName,
      title,
      amount_cents: amountCents,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (expErr || !expense) {
    console.error("[createExpenseAction] erro ao criar despesa:", expErr);
    return {
      error: `Erro ao registrar gasto: ${expErr?.message ?? "tente novamente."}`,
    };
  }

  const nowIso = new Date().toISOString();
  const { error: splitErr } = await supabase
    .from("event_expense_splits")
    .insert(
      splits.map((s) => {
        const target = parseParticipantKey(s.key);
        const isPayer = s.key === payerKey;
        return {
          expense_id: expense.id,
          user_id: target.userId,
          guest_name: target.guestName,
          share_cents: s.shareCents,
          settled: isPayer,
          settled_at: isPayer ? nowIso : null,
        };
      })
    );

  if (splitErr) {
    console.error("[createExpenseAction] erro nos splits:", splitErr);
    return { error: `Erro ao dividir o gasto: ${splitErr.message}` };
  }

  void sendPushToGroup(user.id, {
    title: "Novo gasto no Racha-Conta",
    body: `${title} · ${formatBRL(amountCents)}`,
    url: `/events/${payload.eventId}`,
  });

  revalidatePath(`/events/${payload.eventId}`);
  return {};
}

export async function toggleSplitSettledAction(payload: {
  eventId: string;
  fromKey: string;
  toKey: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const from = parseParticipantKey(payload.fromKey);
  const to = parseParticipantKey(payload.toKey);

  const { data: eventExpenses, error: fetchErr } = await supabase
    .from("event_expenses")
    .select("id, paid_by, paid_by_guest_name")
    .eq("event_id", payload.eventId);

  if (fetchErr) {
    return { error: `Erro ao buscar despesas: ${fetchErr.message}` };
  }

  const matchPayer = (
    exp: { paid_by: string | null; paid_by_guest_name: string | null },
    target: { userId: string | null; guestName: string | null }
  ) =>
    target.userId
      ? exp.paid_by === target.userId
      : exp.paid_by_guest_name === target.guestName;

  const paidByToIds = (eventExpenses ?? [])
    .filter((e) => matchPayer(e, to))
    .map((e) => e.id as string);

  const paidByFromIds = (eventExpenses ?? [])
    .filter((e) => matchPayer(e, from))
    .map((e) => e.id as string);

  const nowIso = new Date().toISOString();

  if (paidByToIds.length > 0) {
    let query = supabase
      .from("event_expense_splits")
      .update({ settled: true, settled_at: nowIso })
      .in("expense_id", paidByToIds)
      .eq("settled", false);

    query = from.userId
      ? query.eq("user_id", from.userId)
      : query.eq("guest_name", from.guestName ?? "");

    const { error } = await query;
    if (error) {
      return { error: `Erro ao quitar pagamento: ${error.message}` };
    }
  }

  if (paidByFromIds.length > 0) {
    let query = supabase
      .from("event_expense_splits")
      .update({ settled: true, settled_at: nowIso })
      .in("expense_id", paidByFromIds)
      .eq("settled", false);

    query = to.userId
      ? query.eq("user_id", to.userId)
      : query.eq("guest_name", to.guestName ?? "");

    await query;
  }

  revalidatePath(`/events/${payload.eventId}`);
  return {};
}

export async function deleteExpenseAction(
  expenseId: string,
  eventId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: existing } = await supabase
    .from("event_expenses")
    .select("created_by, paid_by")
    .eq("id", expenseId)
    .maybeSingle();

  if (!existing) {
    return { error: "Gasto não encontrado." };
  }

  if (existing.created_by !== user.id && existing.paid_by !== user.id) {
    return { error: "Apenas quem registrou ou pagou pode excluir este gasto." };
  }

  const { error } = await supabase
    .from("event_expenses")
    .delete()
    .eq("id", expenseId);

  if (error) {
    console.error("[deleteExpenseAction] erro:", error);
    return { error: `Erro ao excluir gasto: ${error.message}` };
  }

  revalidatePath(`/events/${eventId}`);
  return {};
}
