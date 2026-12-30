"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Receipt,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getInitials } from "@/lib/events";
import { formatBRL, isRemindedWithin24h } from "@/lib/expenses";
import type { PendingDebtItem, PendingDebtsSummary } from "@/lib/pending-debts";
import {
  sendDebtReminderAction,
  toggleSplitSettledAction,
} from "@/app/events/expense-actions";

export function PendingDebtsSection({
  summary,
  variant = "feed",
}: {
  summary: PendingDebtsSummary;
  variant?: "feed" | "profile";
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [remindedOverrides, setRemindedOverrides] = useState<
    Record<string, string>
  >({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const hasPending = summary.iOwe.length > 0 || summary.owedToMe.length > 0;

  if (variant === "feed" && !hasPending) {
    return null;
  }

  const defaultTab = summary.iOwe.length > 0 ? "owe" : "receive";

  const handleCopyPix = async (item: PendingDebtItem) => {
    if (!item.toPixKey) {
      toast.error(
        `${item.toLabel} ainda não cadastrou a chave Pix no Perfil.`
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(item.toPixKey);
      const k = `${item.eventId}-${item.toKey}`;
      setCopiedKey(k);
      toast.success(`Chave Pix de ${item.toLabel} copiada!`);
      setTimeout(() => setCopiedKey((prev) => (prev === k ? null : prev)), 2000);
    } catch {
      toast.error("Não foi possível copiar para a área de transferência.");
    }
  };

  const handleSettle = (item: PendingDebtItem) => {
    const actionKey = `settle-${item.eventId}-${item.fromKey}-${item.toKey}`;
    setBusyKey(actionKey);
    startTransition(async () => {
      try {
        const res = await toggleSplitSettledAction({
          eventId: item.eventId,
          fromKey: item.fromKey,
          toKey: item.toKey,
        });
        if (res.error) {
          toast.error(res.error);
          return;
        }
        toast.success("Pagamento marcado como quitado.");
        router.refresh();
      } finally {
        setBusyKey(null);
      }
    });
  };

  const handleRemind = (item: PendingDebtItem) => {
    if (!item.fromUserId) return;
    const pairKey = `${item.eventId}-${item.fromKey}`;
    setBusyKey(`remind-${pairKey}`);
    startTransition(async () => {
      try {
        const res = await sendDebtReminderAction({
          eventId: item.eventId,
          debtorUserId: item.fromUserId!,
          amountCents: item.amountCents,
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
        toast.success(`Lembrete enviado para ${item.fromLabel}.`);
        router.refresh();
      } finally {
        setBusyKey(null);
      }
    });
  };

  const feedSummaryText =
    summary.totalIOweCents > 0
      ? `Você tem ${formatBRL(summary.totalIOweCents)} pendentes em ${summary.oweEventsCount} ${summary.oweEventsCount === 1 ? "rolê" : "rolês"}`
      : `Você tem ${formatBRL(summary.totalOwedToMeCents)} a receber em ${summary.receiveEventsCount} ${summary.receiveEventsCount === 1 ? "rolê" : "rolês"}`;

  return (
    <>
      {variant === "feed" ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-pink-500/35 bg-gradient-to-r from-pink-500/15 via-rose-500/10 to-zinc-900/90 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/20 text-pink-300">
              <Wallet className="size-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-pink-300">
                Contas Pendentes
              </p>
              <p className="truncate text-xs font-medium text-zinc-100">
                {feedSummaryText}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-3 py-1.5 text-xs font-semibold text-zinc-50 shadow-sm hover:from-pink-600 hover:to-rose-600"
          >
            <Receipt className="size-3.5" strokeWidth={2} />
            Acertar agora
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
              <Wallet className="size-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-100">
                Central de Contas
              </p>
              <p className="truncate text-xs text-zinc-400">
                {hasPending
                  ? `Devo ${formatBRL(summary.totalIOweCents)} · A receber ${formatBRL(summary.totalOwedToMeCents)}`
                  : "Nenhuma pendência no Racha-Conta"}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setModalOpen(true)}
            className="h-8 shrink-0 rounded-xl border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-100 hover:border-pink-500/40 hover:text-pink-300"
          >
            Abrir
          </Button>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-zinc-950/85 p-3 backdrop-blur-sm sm:items-center"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="size-4 text-pink-400" strokeWidth={1.75} />
                <h2 className="text-base font-semibold text-zinc-50">
                  Central de Acerto Rápido
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar central de acerto"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <Tabs defaultValue={defaultTab} className="mt-4 w-full">
              <TabsList className="grid w-full grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                <TabsTrigger
                  value="owe"
                  className="rounded-lg text-xs font-semibold data-[state=active]:bg-pink-500 data-[state=active]:text-zinc-50"
                >
                  Devo ({summary.iOwe.length})
                </TabsTrigger>
                <TabsTrigger
                  value="receive"
                  className="rounded-lg text-xs font-semibold data-[state=active]:bg-pink-500 data-[state=active]:text-zinc-50"
                >
                  A receber ({summary.owedToMe.length})
                </TabsTrigger>
              </TabsList>

              {/* Aba DEVO */}
              <TabsContent value="owe" className="mt-3 space-y-2.5">
                {summary.iOwe.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 py-6 text-center">
                    <CheckCircle2
                      className="size-5 text-emerald-400"
                      strokeWidth={2}
                    />
                    <p className="text-xs font-semibold text-emerald-300">
                      Você não deve nada no momento.
                    </p>
                  </div>
                ) : (
                  summary.iOwe.map((item) => {
                    const settleKey = `settle-${item.eventId}-${item.fromKey}-${item.toKey}`;
                    const isSettling = isPending && busyKey === settleKey;
                    const isCopied =
                      copiedKey === `${item.eventId}-${item.toKey}`;

                    return (
                      <div
                        key={`${item.eventId}-${item.toKey}`}
                        className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar className="size-8 shrink-0 border border-zinc-800">
                              {item.toAvatarUrl && (
                                <AvatarImage
                                  src={item.toAvatarUrl}
                                  alt={item.toLabel}
                                  className="object-cover"
                                />
                              )}
                              <AvatarFallback className="bg-zinc-800 text-[11px] font-bold text-zinc-200">
                                {getInitials(item.toLabel)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-zinc-100">
                                {item.toLabel}
                              </p>
                              <Link
                                href={`/events/${item.eventId}`}
                                onClick={() => setModalOpen(false)}
                                className="inline-flex max-w-full items-center gap-1 truncate text-[11px] text-zinc-400 hover:text-pink-300"
                              >
                                <span className="truncate">
                                  {item.eventTitle}
                                </span>
                                <ArrowUpRight className="size-3 shrink-0" />
                              </Link>
                            </div>
                          </div>

                          <span className="shrink-0 font-mono text-sm font-bold text-pink-300">
                            {formatBRL(item.amountCents)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => handleCopyPix(item)}
                            className="h-8 rounded-lg border-zinc-800 bg-zinc-900 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800"
                          >
                            {isCopied ? (
                              <>
                                <Check
                                  className="mr-1.5 size-3 text-emerald-400"
                                  strokeWidth={2}
                                />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="mr-1.5 size-3" strokeWidth={2} />
                                Copiar Pix
                              </>
                            )}
                          </Button>

                          <Button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleSettle(item)}
                            className="h-8 rounded-lg bg-emerald-600 text-[11px] font-semibold text-zinc-50 hover:bg-emerald-700"
                          >
                            {isSettling ? (
                              <Loader2 className="mr-1.5 size-3 animate-spin" />
                            ) : (
                              <CheckCircle2
                                className="mr-1.5 size-3"
                                strokeWidth={2}
                              />
                            )}
                            Marcar pago
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </TabsContent>

              {/* Aba A RECEBER */}
              <TabsContent value="receive" className="mt-3 space-y-2.5">
                {summary.owedToMe.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/60 py-6 text-center">
                    <Receipt className="size-5 text-zinc-500" strokeWidth={1.75} />
                    <p className="text-xs font-medium text-zinc-400">
                      Nenhum valor a receber em aberto.
                    </p>
                  </div>
                ) : (
                  summary.owedToMe.map((item) => {
                    const pairKey = `${item.eventId}-${item.fromKey}`;
                    const settleKey = `settle-${item.eventId}-${item.fromKey}-${item.toKey}`;
                    const remindKey = `remind-${pairKey}`;
                    const isSettling = isPending && busyKey === settleKey;
                    const isReminding = isPending && busyKey === remindKey;
                    const effectiveRemindedAt =
                      remindedOverrides[pairKey] ?? item.lastRemindedAt;
                    const alreadyReminded =
                      isRemindedWithin24h(effectiveRemindedAt);
                    const canRemind = !item.fromIsGuest && Boolean(item.fromUserId);

                    return (
                      <div
                        key={pairKey}
                        className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar className="size-8 shrink-0 border border-zinc-800">
                              {item.fromAvatarUrl && (
                                <AvatarImage
                                  src={item.fromAvatarUrl}
                                  alt={item.fromLabel}
                                  className="object-cover"
                                />
                              )}
                              <AvatarFallback className="bg-zinc-800 text-[11px] font-bold text-zinc-200">
                                {getInitials(item.fromLabel)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-zinc-100">
                                {item.fromLabel}
                                {item.fromIsGuest ? " (Convidado)" : ""}
                              </p>
                              <Link
                                href={`/events/${item.eventId}`}
                                onClick={() => setModalOpen(false)}
                                className="inline-flex max-w-full items-center gap-1 truncate text-[11px] text-zinc-400 hover:text-pink-300"
                              >
                                <span className="truncate">
                                  {item.eventTitle}
                                </span>
                                <ArrowUpRight className="size-3 shrink-0" />
                              </Link>
                            </div>
                          </div>

                          <span className="shrink-0 font-mono text-sm font-bold text-emerald-300">
                            {formatBRL(item.amountCents)}
                          </span>
                        </div>

                        <div
                          className={
                            canRemind
                              ? "grid grid-cols-2 gap-2"
                              : "grid grid-cols-1"
                          }
                        >
                          <Button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleSettle(item)}
                            className="h-8 rounded-lg bg-emerald-600 text-[11px] font-semibold text-zinc-50 hover:bg-emerald-700"
                          >
                            {isSettling ? (
                              <Loader2 className="mr-1.5 size-3 animate-spin" />
                            ) : (
                              <CheckCircle2
                                className="mr-1.5 size-3"
                                strokeWidth={2}
                              />
                            )}
                            Marcar pago
                          </Button>

                          {canRemind && (
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isPending || alreadyReminded}
                              onClick={() => handleRemind(item)}
                              className="h-8 rounded-lg border-zinc-800 bg-zinc-900 text-[11px] font-semibold text-zinc-200 hover:border-pink-500/40 hover:text-pink-300 disabled:opacity-60"
                            >
                              {isReminding ? (
                                <Loader2 className="mr-1.5 size-3 animate-spin" />
                              ) : (
                                <Bell
                                  className="mr-1.5 size-3 text-pink-400"
                                  strokeWidth={2}
                                />
                              )}
                              {alreadyReminded ? "Lembrado" : "Lembrar"}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}
    </>
  );
}
