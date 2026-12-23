import type { ProfileSummary } from "@/lib/events";

export type ProfileWithPix = ProfileSummary & {
  pix_key: string | null;
};

export type ExpenseSplitItem = {
  id: string;
  expense_id: string;
  user_id: string;
  share_cents: number;
  settled: boolean;
  settled_at: string | null;
};

export type EventExpenseItem = {
  id: string;
  event_id: string;
  paid_by: string;
  title: string;
  amount_cents: number;
  created_by: string;
  created_at: string;
  splits: ExpenseSplitItem[];
};

export type SettlementTransfer = {
  from: ProfileSummary;
  to: ProfileSummary;
  amountCents: number;
  toPixKey: string | null;
};

export function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

/**
 * Divide `amountCents` igualmente entre `userIds`, distribuindo
 * eventuais centavos de resto nos primeiros participantes para que
 * a soma das parcelas seja exatamente igual a `amountCents`.
 */
export function splitAmountEqually(
  amountCents: number,
  userIds: string[]
): Array<{ userId: string; shareCents: number }> {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  const count = uniqueIds.length;
  if (count === 0 || amountCents <= 0) return [];

  const base = Math.floor(amountCents / count);
  const remainder = amountCents % count;

  return uniqueIds.map((userId, index) => ({
    userId,
    shareCents: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Algoritmo guloso de simplificação de dívidas (devedores -> credores).
 * Considera apenas splits com `settled === false` e `user_id !== paid_by`.
 */
export function calculateSettlements(
  expenses: EventExpenseItem[],
  profiles: ProfileWithPix[]
): SettlementTransfer[] {
  const profileMap = new Map<string, ProfileWithPix>(
    profiles.map((p) => [p.id, p])
  );

  const balances = new Map<string, number>();

  for (const expense of expenses) {
    for (const split of expense.splits) {
      if (split.settled) continue;
      if (split.user_id === expense.paid_by) continue;
      if (split.share_cents <= 0) continue;

      // Pagador tem crédito (+), devedor tem débito (-)
      balances.set(
        expense.paid_by,
        (balances.get(expense.paid_by) ?? 0) + split.share_cents
      );
      balances.set(
        split.user_id,
        (balances.get(split.user_id) ?? 0) - split.share_cents
      );
    }
  }

  const debtors: Array<{ userId: string; amount: number }> = [];
  const creditors: Array<{ userId: string; amount: number }> = [];

  for (const [userId, balance] of balances.entries()) {
    if (balance < 0) {
      debtors.push({ userId, amount: -balance });
    } else if (balance > 0) {
      creditors.push({ userId, amount: balance });
    }
  }

  // Ordena do maior valor para o menor para minimizar número de transferências
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmount = Math.min(debtor.amount, creditor.amount);

    if (transferAmount > 0) {
      const fromProfile = profileMap.get(debtor.userId) ?? {
        id: debtor.userId,
        name: "Membro",
        nickname: "Membro",
        avatar_url: null,
        pix_key: null,
      };
      const toProfile = profileMap.get(creditor.userId) ?? {
        id: creditor.userId,
        name: "Membro",
        nickname: "Membro",
        avatar_url: null,
        pix_key: null,
      };

      transfers.push({
        from: {
          id: fromProfile.id,
          name: fromProfile.name,
          nickname: fromProfile.nickname,
          avatar_url: fromProfile.avatar_url,
        },
        to: {
          id: toProfile.id,
          name: toProfile.name,
          nickname: toProfile.nickname,
          avatar_url: toProfile.avatar_url,
        },
        amountCents: transferAmount,
        toPixKey: toProfile.pix_key ?? null,
      });
    }

    debtor.amount -= transferAmount;
    creditor.amount -= transferAmount;

    if (debtor.amount === 0) i++;
    if (creditor.amount === 0) j++;
  }

  return transfers;
}
