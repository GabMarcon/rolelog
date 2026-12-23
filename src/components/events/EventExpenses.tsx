"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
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
  calculateSettlements,
  formatBRL,
  type EventExpenseItem,
  type ProfileWithPix,
} from "@/lib/expenses";
import { cn } from "@/lib/utils";
import {
  createExpenseAction,
  deleteExpenseAction,
  toggleSplitSettledAction,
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
  currentUserId,
  expenses,
  profiles,
  defaultSplitUserIds,
}: {
  eventId: string;
  currentUserId: string;
  expenses: EventExpenseItem[];
  profiles: ProfileWithPix[];
  defaultSplitUserIds: string[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [amountDisplay, setAmountDisplay] = useState("");
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [selectedSplitIds, setSelectedSplitIds] = useState<string[]>(
    defaultSplitUserIds.length > 0
      ? defaultSplitUserIds
      : profiles.map((p) => p.id)
  );
  const [isPending, startTransition] = useTransition();

  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );

  const totalCents = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount_cents, 0),
    [expenses]
  );

  const settlements = useMemo(
    () => calculateSettlements(expenses, profiles),
    [expenses, profiles]
  );

  const toggleSplitMember = (uid: string) => {
    setSelectedSplitIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = parseBRLToCents(amountDisplay);
    if (!title.trim() || amountCents <= 0) {
      toast.error("Preencha a descrição e um valor válido.");
      return;
    }
    if (selectedSplitIds.length === 0) {
      toast.error("Selecione pelo menos 1 membro para dividir.");
      return;
    }

    startTransition(async () => {
      const res = await createExpenseAction({
        eventId,
        title,
        amountCents,
        paidBy,
        participantIds: selectedSplitIds,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Gasto registrado no Racha-Conta!");
      setTitle("");
      setAmountDisplay("");
      setPaidBy(currentUserId);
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

  const handleSettle = (fromUserId: string, toUserId: string) => {
    startTransition(async () => {
      const res = await toggleSplitSettledAction({
        eventId,
        fromUserId,
        toUserId,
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
          onClick={() => setModalOpen(true)}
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
            {settlements.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 py-4 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="size-4" strokeWidth={2} />
                Tudo quitado neste rolê!
              </div>
            ) : (
              settlements.map((transfer) => {
                const fromName = transfer.from.nickname || transfer.from.name;
                const toName = transfer.to.nickname || transfer.to.name;
                return (
                  <div
                    key={`${transfer.from.id}-${transfer.to.id}`}
                    className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-zinc-100">
                        <span className="truncate">{fromName}</span>
                        <ArrowRight
                          className="size-3.5 shrink-0 text-pink-400"
                          strokeWidth={2}
                        />
                        <span className="truncate">{toName}</span>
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
                          handleCopyPix(transfer.toPixKey, toName)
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
                          handleSettle(transfer.from.id, transfer.to.id)
                        }
                        className="h-8 rounded-lg bg-emerald-600 text-[11px] font-semibold text-zinc-50 hover:bg-emerald-700"
                      >
                        <CheckCircle2
                          className="mr-1.5 size-3"
                          strokeWidth={2}
                        />
                        Marcar pago
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </TabsContent>

          {/* Bloco Gastos */}
          <TabsContent value="expenses" className="mt-3 space-y-2">
            {expenses.map((expense) => {
              const payer = profileMap.get(expense.paid_by);
              const payerName = payer?.nickname || payer?.name || "Membro";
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
                      Pago por {payerName} · dividido por{" "}
                      {expense.splits.length}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-100">
                      {formatBRL(expense.amount_cents)}
                    </span>

                    {canDelete && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(expense.id)}
                        aria-label="Excluir gasto"
                        className="flex size-7 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      >
                        <Trash2 className="size-3.5" strokeWidth={1.75} />
                      </button>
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
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-50">
                <Receipt className="size-4 text-pink-400" strokeWidth={1.75} />
                Adicionar gasto
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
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
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="h-9 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base text-zinc-100 focus:border-pink-500 focus:outline-none"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nickname || p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Rateio */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Quem entra no rateio?
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {selectedSplitIds.length} selecionados
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {profiles.map((p) => {
                    const selected = selectedSplitIds.includes(p.id);
                    const label = p.nickname || p.name;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleSplitMember(p.id)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition-colors",
                          selected
                            ? "border-pink-500 bg-pink-500/15 text-zinc-50"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400"
                        )}
                      >
                        <Avatar className="size-5 border border-zinc-800">
                          {p.avatar_url && (
                            <AvatarImage
                              src={p.avatar_url}
                              alt={label}
                              className="object-cover"
                            />
                          )}
                          <AvatarFallback className="bg-zinc-800 text-[9px] font-bold text-zinc-200">
                            {selected ? (
                              <Check className="size-3 text-pink-300" />
                            ) : (
                              getInitials(label)
                            )}
                          </AvatarFallback>
                        </Avatar>
                        <span>{label}</span>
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
