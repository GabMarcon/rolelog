"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getInitials } from "@/lib/events";
import {
  buildExpenseParticipants,
  calculateSettlements,
  formatBRL,
  getExpensePayerKey,
  getSplitParticipantKey,
  isRemindedWithin24h,
  memberKey,
  type EventExpenseItem,
  type ProfileWithPix,
} from "@/lib/expenses";
import { cn } from "@/lib/utils";
import {
  createExpenseAction,
  deleteExpenseAction,
  sendDebtReminderAction,
  toggleSplitSettledAction,
  updateExpenseAction,
} from "@/app/events/expense-actions";

function parseBRLToCents(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  return Number.parseInt(digits, 10);
}

function formatInputMask(raw: string): string {
  const cents = parseBRLToCents(raw);
  if (cents === 0) return "";
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function EventExpenses({
  eventId,
  eventTitle,
  currentUserId,
  expenses,
  profiles,
  guestNames,
  defaultSplitKeys,
}: {
  eventId: string;
  eventTitle: string;
  currentUserId: string;
  expenses: EventExpenseItem[];
  profiles: ProfileWithPix[];
  guestNames: string[];
  defaultSplitKeys: string[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [remindedOverrides, setRemindedOverrides] = useState<
    Record<string, string>
  >({});
  const [title, setTitle] = useState("");
  const [amountDisplay, setAmountDisplay] = useState("");
  const [paidByKey, setPaidByKey] = useState(memberKey(currentUserId));

  const allParticipants = useMemo(
    () => buildExpenseParticipants(profiles, guestNames),
    [profiles, guestNames]
  );

  const [selectedSplitKeys, setSelectedSplitKeys] = useState<string[]>(
    defaultSplitKeys.length > 0
      ? defaultSplitKeys
      : allParticipants.map((p) => p.key)
  );
  const [isPending, startTransition] = useTransition();

  const participantMap = useMemo(
    () => new Map(allParticipants.map((p) => [p.key, p])),
    [allParticipants]
  );

  const totalCents = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount_cents, 0),
    [expenses]
  );

  const settlements = useMemo(
    () => calculateSettlements(expenses, allParticipants),
    [expenses, allParticipants]
  );

  const latestReminderByPair = useMemo(() => {
    const map = new Map<string, string>();
    for (const exp of expenses) {
      const pKey = getExpensePayerKey(exp);
      for (const s of exp.splits) {
        if (!s.settled && s.last_reminded_at) {
          const dKey = getSplitParticipantKey(s);
          const pairKey = `${dKey}->${pKey}`;
          const prev = map.get(pairKey);
          if (!prev || s.last_reminded_at > prev) {
            map.set(pairKey, s.last_reminded_at);
          }
        }
      }
    }
    return map;
  }, [expenses]);

  const handleRemind = (
    debtorUserId: string,
    debtorLabel: string,
    pairKey: string,
    amountCents: number
  ) => {
    startTransition(async () => {
      const res = await sendDebtReminderAction({
        eventId,
        debtorUserId,
        amountCents,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.lastRemindedAt) {
        setRemindedOverrides((prev) => ({
          ...prev,
          [pairKey]: res.lastRemindedAt!,
        }));
      }
      toast.success(`Lembrete enviado para ${debtorLabel}.`);
      router.refresh();
    });
  };

  const toggleSplitParticipant = (key: string) => {
    setSelectedSplitKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const openCreateModal = () => {
    setEditingExpenseId(null);
    setTitle("");
    setAmountDisplay("");
    setPaidByKey(memberKey(currentUserId));
    setSelectedSplitKeys(
      defaultSplitKeys.length > 0
        ? defaultSplitKeys
        : allParticipants.map((p) => p.key)
    );
    setModalOpen(true);
  };

  const openEditModal = (expense: EventExpenseItem) => {
    setEditingExpenseId(expense.id);
    setTitle(expense.title);
    setAmountDisplay(formatInputMask(String(expense.amount_cents)));
    setPaidByKey(getExpensePayerKey(expense));
    const keys = expense.splits.map((s) => getSplitParticipantKey(s));
    setSelectedSplitKeys(
      keys.length > 0 ? keys : allParticipants.map((p) => p.key)
    );
    setModalOpen(true);
  };

  const toggleAllParticipants = () => {
    if (selectedSplitKeys.length === allParticipants.length) {
      setSelectedSplitKeys([]);
    } else {
      setSelectedSplitKeys(allParticipants.map((p) => p.key));
    }
  };

  const handleCopySummary = async () => {
    const settledCount = expenses.reduce((acc, exp) => {
      const pKey = getExpensePayerKey(exp);
      return (
        acc +
        exp.splits.filter(
          (s) => s.settled && getSplitParticipantKey(s) !== pKey
        ).length
      );
    }, 0);

    const lines: string[] = [
      `Racha-Conta - ${eventTitle}`,
      `Total gasto: ${formatBRL(totalCents)}`,
      "",
    ];

    if (settlements.length === 0) {
      lines.push("Tudo quitado neste role!");
    } else {
      lines.push("Acerto simplificado:");
      for (const t of settlements) {
        const fromLabel = `${t.from.label}${t.from.isGuest ? " (Convidado)" : ""}`;
        const toLabel = `${t.to.label}${t.to.isGuest ? " (Convidado)" : ""}`;
        const pixInfo = t.toPixKey ? `Pix: ${t.toPixKey}` : "Pix nao cadastrado";
        lines.push(
          `- ${fromLabel} -> ${toLabel}: ${formatBRL(t.amountCents)} | ${pixInfo}`
        );
      }
    }

    if (settledCount > 0) {
      lines.push("");
      lines.push(
        `Itens ja quitados: ${settledCount} ${settledCount === 1 ? "pagamento" : "pagamentos"}`
      );
    }

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedSummary(true);
      toast.success("Resumo copiado para a área de transferência");
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      toast.error("Não foi possível copiar o resumo.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = parseBRLToCents(amountDisplay);
    if (!title.trim() || amountCents <= 0) {
      toast.error("Preencha a descrição e um valor válido.");
      return;
    }
    if (selectedSplitKeys.length === 0) {
      toast.error("Selecione pelo menos 1 participante para dividir.");
      return;
    }

    startTransition(async () => {
      const res = editingExpenseId
        ? await updateExpenseAction({
            expenseId: editingExpenseId,
            eventId,
            title,
            amountCents,
            paidByKey,
            participantKeys: selectedSplitKeys,
          })
        : await createExpenseAction({
            eventId,
            title,
            amountCents,
            paidByKey,
            participantKeys: selectedSplitKeys,
          });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success(
        editingExpenseId
          ? "Gasto atualizado no Racha-Conta!"
          : "Gasto registrado no Racha-Conta!"
      );
      setEditingExpenseId(null);
      setTitle("");
      setAmountDisplay("");
      setPaidByKey(memberKey(currentUserId));
      setModalOpen(false);
      router.refresh();
    });
  };

  const handleCopyPix = async (pixKey: string | null, creditorName: string) => {
    if (!pixKey) {
      toast.error(
        `${creditorName} ainda não cadastrou a chave Pix no Perfil.`
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(pixKey);
      toast.success(`Chave Pix de ${creditorName} copiada!`);
    } catch {
      toast.error("Não foi possível copiar para a área de transferência.");
    }
  };

  const handleSettle = (fromKey: string, toKey: string) => {
    startTransition(async () => {
      const res = await toggleSplitSettledAction({
        eventId,
        fromKey,
        toKey,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Pagamento marcado como quitado.");
      router.refresh();
    });
  };

  const handleDelete = (expenseId: string) => {
    startTransition(async () => {
      const res = await deleteExpenseAction(expenseId, eventId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Gasto removido.");
      router.refresh();
    });
  };

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <Receipt className="size-4 text-pink-400" strokeWidth={1.75} />
            Racha-Conta
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Total:{" "}
            <span className="font-semibold text-zinc-100">
              {formatBRL(totalCents)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-3 py-1.5 text-xs font-semibold text-zinc-50 hover:from-pink-600 hover:to-rose-600"
        >
          <Plus className="size-3.5" strokeWidth={2} />
          Adicionar gasto
        </button>
      </div>

      {/* Abas: Acerto de Contas vs Gastos */}
      {expenses.length > 0 && (
        <Tabs defaultValue="settlements" className="w-full">
          <TabsList className="grid w-full grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
            <TabsTrigger
              value="settlements"
              className="rounded-lg text-xs font-semibold data-[state=active]:bg-pink-500 data-[state=active]:text-zinc-50"
            >
              Acerto ({settlements.length})
            </TabsTrigger>
            <TabsTrigger
              value="expenses"
              className="rounded-lg text-xs font-semibold data-[state=active]:bg-pink-500 data-[state=active]:text-zinc-50"
            >
              Gastos ({expenses.length})
            </TabsTrigger>
          </TabsList>

          {/* Bloco Acerto de Contas */}
          <TabsContent value="settlements" className="mt-3 space-y-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleCopySummary}
              className="h-9 w-full rounded-xl border-zinc-800 bg-zinc-950 text-xs font-semibold text-zinc-200 hover:border-pink-500/40 hover:bg-zinc-900"
            >
              {copiedSummary ? (
                <>
                  <Check className="mr-1.5 size-3.5 text-emerald-400" strokeWidth={2} />
                  Resumo copiado
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 size-3.5 text-pink-400" strokeWidth={2} />
                  Copiar resumo
                </>
              )}
            </Button>

            {settlements.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 py-4 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="size-4" strokeWidth={2} />
                Tudo quitado neste rolê!
              </div>
            ) : (
              settlements.map((transfer) => (
                <div
                  key={`${transfer.from.key}-${transfer.to.key}`}
                  className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-zinc-100">
                      <span className="truncate">
                        {transfer.from.label}
                        {transfer.from.isGuest ? " (Convidado)" : ""}
                      </span>
                      <ArrowRight
                        className="size-3.5 shrink-0 text-pink-400"
                        strokeWidth={2}
                      />
                      <span className="truncate">
                        {transfer.to.label}
                        {transfer.to.isGuest ? " (Convidado)" : ""}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-pink-300">
                      {formatBRL(transfer.amountCents)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPending}
                      onClick={() =>
                        handleCopyPix(transfer.toPixKey, transfer.to.label)
                      }
                      className="h-8 rounded-lg border-zinc-800 bg-zinc-900 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800"
                    >
                      <Copy className="mr-1.5 size-3" strokeWidth={2} />
                      Copiar Pix
                    </Button>

                    <Button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        handleSettle(transfer.from.key, transfer.to.key)
                      }
                      className="h-8 rounded-lg bg-emerald-600 text-[11px] font-semibold text-zinc-50 hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="mr-1.5 size-3" strokeWidth={2} />
                      Marcar pago
                    </Button>
                  </div>

                  {transfer.to.userId === currentUserId &&
                    !transfer.from.isGuest &&
                    transfer.from.userId && (() => {
                      const pairKey = `${transfer.from.key}->${transfer.to.key}`;
                      const lastAt =
                        remindedOverrides[pairKey] ??
                        latestReminderByPair.get(pairKey) ??
                        null;
                      const alreadyReminded = isRemindedWithin24h(lastAt);
                      return (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending || alreadyReminded}
                          onClick={() =>
                            handleRemind(
                              transfer.from.userId!,
                              transfer.from.label,
                              pairKey,
                              transfer.amountCents
                            )
                          }
                          className="h-8 w-full rounded-lg border-zinc-800 bg-zinc-900 text-[11px] font-semibold text-zinc-200 hover:border-pink-500/40 hover:text-pink-300 disabled:opacity-60"
                        >
                          <Bell
                            className="mr-1.5 size-3 text-pink-400"
                            strokeWidth={2}
                          />
                          {alreadyReminded ? "Lembrado" : "Lembrar"}
                        </Button>
                      );
                    })()}
                </div>
              ))
            )}
          </TabsContent>

          {/* Bloco Gastos */}
          <TabsContent value="expenses" className="mt-3 space-y-2">
            {expenses.map((expense) => {
              const pKey = getExpensePayerKey(expense);
              const payer = participantMap.get(pKey);
              const payerName =
                payer?.label ?? expense.paid_by_guest_name ?? "Membro";
              const canDelete =
                expense.created_by === currentUserId ||
                expense.paid_by === currentUserId;

              return (
                <div
                  key={expense.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-zinc-100">
                      {expense.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Pago por {payerName}
                      {expense.paid_by_guest_name ? " (Convidado)" : ""} ·
                      dividido por {expense.splits.length}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-100">
                      {formatBRL(expense.amount_cents)}
                    </span>

                    {canDelete && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => openEditModal(expense)}
                          aria-label="Editar gasto"
                          className="flex size-7 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-pink-500/50 hover:text-pink-300"
                        >
                          <Pencil className="size-3.5" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDelete(expense.id)}
                          aria-label="Excluir gasto"
                          className="flex size-7 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="size-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </TabsContent>
        </Tabs>
      )}

      {/* Modal Adicionar Gasto */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/85 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-50">
                <Receipt className="size-4 text-pink-400" strokeWidth={1.75} />
                {editingExpenseId ? "Editar gasto" : "Adicionar gasto"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingExpenseId(null);
                }}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="expense-title"
                  className="text-xs font-medium text-zinc-300"
                >
                  Descrição
                </label>
                <Input
                  id="expense-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Ex: Carne e carvão, Uber, Cerveja..."
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="expense-amount"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Valor (R$)
                  </label>
                  <Input
                    id="expense-amount"
                    inputMode="numeric"
                    value={amountDisplay}
                    onChange={(e) =>
                      setAmountDisplay(formatInputMask(e.target.value))
                    }
                    required
                    placeholder="0,00"
                    className="rounded-xl border-zinc-800 bg-zinc-950 font-mono text-zinc-50 placeholder:text-zinc-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="expense-payer"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Quem pagou?
                  </label>
                  <select
                    id="expense-payer"
                    value={paidByKey}
                    onChange={(e) => setPaidByKey(e.target.value)}
                    className="h-9 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base text-zinc-100 focus:border-pink-500 focus:outline-none"
                  >
                    {allParticipants.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                        {p.isGuest ? " (Convidado)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Rateio (membros + convidados) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">
                    Quem entra no rateio? ({selectedSplitKeys.length})
                  </span>
                  <button
                    type="button"
                    onClick={toggleAllParticipants}
                    className="text-xs font-semibold text-pink-400 transition-colors hover:text-pink-300"
                  >
                    {selectedSplitKeys.length === allParticipants.length
                      ? "Limpar seleção"
                      : "Selecionar todos"}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {allParticipants.map((p) => {
                    const selected = selectedSplitKeys.includes(p.key);
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => toggleSplitParticipant(p.key)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition-colors",
                          selected
                            ? "border-pink-500 bg-pink-500/15 text-zinc-50"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400"
                        )}
                      >
                        <Avatar className="size-5 border border-zinc-800">
                          {p.avatarUrl && (
                            <AvatarImage
                              src={p.avatarUrl}
                              alt={p.label}
                              className="object-cover"
                            />
                          )}
                          <AvatarFallback className="bg-zinc-800 text-[9px] font-bold text-zinc-200">
                            {selected ? (
                              <Check className="size-3 text-pink-300" />
                            ) : (
                              getInitials(p.label)
                            )}
                          </AvatarFallback>
                        </Avatar>
                        <span>
                          {p.label}
                          {p.isGuest ? " (Conv.)" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="h-11 w-full rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-sm font-semibold text-zinc-50 hover:from-pink-600 hover:to-rose-600"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar gasto"
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
