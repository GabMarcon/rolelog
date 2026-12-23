"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatBRL, splitAmountEqually } from "@/lib/expenses";
import { sendPushToGroup } from "@/lib/push";

export async function createExpenseAction(payload: {
  eventId: string;
  title: string;
  amountCents: number;
  paidBy: string;
  participantIds: string[];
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
  const paidBy = payload.paidBy.trim() || user.id;
  const splits = splitAmountEqually(amountCents, payload.participantIds);

  if (!title) {
    return { error: "Informe a descrição do gasto." };
  }
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return { error: "Informe um valor maior que zero." };
  }
  if (splits.length === 0) {
    return { error: "Selecione pelo menos 1 membro para o rateio." };
  }

  const { data: expense, error: expErr } = await supabase
    .from("event_expenses")
    .insert({
      event_id: payload.eventId,
      paid_by: paidBy,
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
      splits.map((s) => ({
        expense_id: expense.id,
        user_id: s.userId,
        share_cents: s.shareCents,
        settled: s.userId === paidBy,
        settled_at: s.userId === paidBy ? nowIso : null,
      }))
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
  fromUserId: string;
  toUserId: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  // Busca despesas do evento pagas por toUserId ou fromUserId para quitar pendências entre ambos
  const { data: eventExpenses, error: fetchErr } = await supabase
    .from("event_expenses")
    .select("id, paid_by")
    .eq("event_id", payload.eventId)
    .in("paid_by", [payload.toUserId, payload.fromUserId]);

  if (fetchErr) {
    return { error: `Erro ao buscar despesas: ${fetchErr.message}` };
  }

  const paidByToIds = (eventExpenses ?? [])
    .filter((e) => e.paid_by === payload.toUserId)
    .map((e) => e.id as string);

  const paidByFromIds = (eventExpenses ?? [])
    .filter((e) => e.paid_by === payload.fromUserId)
    .map((e) => e.id as string);

  const nowIso = new Date().toISOString();

  if (paidByToIds.length > 0) {
    const { error } = await supabase
      .from("event_expense_splits")
      .update({ settled: true, settled_at: nowIso })
      .in("expense_id", paidByToIds)
      .eq("user_id", payload.fromUserId)
      .eq("settled", false);

    if (error) {
      return { error: `Erro ao quitar pagamento: ${error.message}` };
    }
  }

  if (paidByFromIds.length > 0) {
    await supabase
      .from("event_expense_splits")
      .update({ settled: true, settled_at: nowIso })
      .in("expense_id", paidByFromIds)
      .eq("user_id", payload.toUserId)
      .eq("settled", false);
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
