"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Dices,
  Loader2,
  Plus,
  Shuffle,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getInitials, type ProfileSummary } from "@/lib/events";
import { cn } from "@/lib/utils";
import {
  drawChallengeAction,
  suggestChallengeAction,
  updateEventChallengeStatusAction,
  type ChallengeDifficulty,
  type EventChallengeStatus,
} from "@/app/events/challenge-actions";

export type EventChallengeItem = {
  id: string;
  user_id: string;
  title: string;
  status: EventChallengeStatus;
  difficulty: ChallengeDifficulty;
  created_at: string;
  profile: ProfileSummary | null;
};

const DIFFICULTY_META: Record<
  ChallengeDifficulty,
  { label: string; className: string }
> = {
  easy: {
    label: "Fácil",
    className: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  },
  medium: {
    label: "Médio",
    className: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  },
  hard: {
    label: "Difícil",
    className: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  },
};

export function EventChallenges({
  eventId,
  currentUserId,
  challenges,
}: {
  eventId: string;
  currentUserId: string;
  challenges: EventChallengeItem[];
}) {
  const router = useRouter();
  const [drawing, startDrawTransition] = useTransition();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDifficulty, setNewDifficulty] =
    useState<ChallengeDifficulty>("medium");
  const [suggesting, startSuggestTransition] = useTransition();

  const myActive = challenges.filter(
    (c) => c.user_id === currentUserId && c.status === "active"
  );
  const othersOrResolved = challenges.filter(
    (c) => !(c.user_id === currentUserId && c.status === "active")
  );

  const handleDraw = () => {
    startDrawTransition(async () => {
      const res = await drawChallengeAction(eventId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Novo desafio sorteado!");
      router.refresh();
    });
  };

  const handleResolve = async (
    id: string,
    status: "completed" | "failed"
  ) => {
    setUpdatingId(id);
    const res = await updateEventChallengeStatusAction(id, eventId, status);
    setUpdatingId(null);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(
      status === "completed"
        ? "Desafio marcado como cumprido."
        : "Desafio marcado como arregou."
    );
    router.refresh();
  };

  const handleSuggest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("Digite o texto do desafio.");
      return;
    }

    startSuggestTransition(async () => {
      const res = await suggestChallengeAction({
        title: newTitle,
        difficulty: newDifficulty,
        eventId,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Desafio adicionado ao banco do grupo.");
      setNewTitle("");
      setNewDifficulty("medium");
      setSuggestOpen(false);
      router.refresh();
    });
  };

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Dices className="size-4 text-violet-400" strokeWidth={1.75} />
          Desafios
        </h2>

        <button
          type="button"
          onClick={() => setSuggestOpen(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
        >
          <Plus className="size-3" strokeWidth={2} />
          Sugerir desafio
        </button>
      </div>

      {/* Botão principal: Sortear Desafio */}
      <Button
        type="button"
        disabled={drawing}
        onClick={handleDraw}
        className="h-11 w-full rounded-xl bg-violet-500 text-sm font-semibold text-zinc-50 hover:bg-violet-600"
      >
        {drawing ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Sorteando...
          </>
        ) : (
          <>
            <Shuffle className="mr-2 size-4" strokeWidth={2} />
            Sortear Desafio
          </>
        )}
      </Button>

      {/* Meus desafios ativos */}
      {myActive.length > 0 && (
        <div className="space-y-2.5 pt-1">
          {myActive.map((item) => {
            const diff = DIFFICULTY_META[item.difficulty] ?? DIFFICULTY_META.medium;
            const busy = updatingId === item.id;
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-xl border border-violet-500/35 bg-violet-500/10 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
                    Seu desafio ativo
                  </span>
                  <Badge
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                      diff.className
                    )}
                  >
                    {diff.label}
                  </Badge>
                </div>

                <p className="text-sm font-semibold leading-snug text-zinc-50">
                  {item.title}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => handleResolve(item.id, "completed")}
                    className="h-9 rounded-xl bg-emerald-600 text-xs font-semibold text-zinc-50 hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="mr-1.5 size-3.5" strokeWidth={2} />
                    Cumpri
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => handleResolve(item.id, "failed")}
                    className="h-9 rounded-xl border-red-500/35 bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <XCircle className="mr-1.5 size-3.5" strokeWidth={2} />
                    Arreguei
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Desafios dos outros membros e concluídos */}
      {othersOrResolved.length > 0 && (
        <div className="space-y-2 border-t border-zinc-800/80 pt-3">
          {othersOrResolved.map((item) => {
            const memberName =
              item.profile?.nickname || item.profile?.name || "Membro";
            return (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3"
              >
                <Avatar className="mt-0.5 size-7 shrink-0 border border-zinc-800">
                  {item.profile?.avatar_url && (
                    <AvatarImage
                      src={item.profile.avatar_url}
                      alt={memberName}
                      className="object-cover"
                    />
                  )}
                  <AvatarFallback className="bg-zinc-800 text-[10px] font-bold text-zinc-200">
                    {getInitials(memberName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-zinc-200">
                      {memberName}
                    </span>

                    {item.status === "completed" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="size-3" strokeWidth={2} />
                        Cumprido
                      </span>
                    ) : item.status === "failed" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-300">
                        <XCircle className="size-3" strokeWidth={2} />
                        Arregou
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        <Clock className="size-3" strokeWidth={2} />
                        Em andamento
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-400">
                    {item.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Sugerir Desafio */}
      {suggestOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-50">
                <Dices className="size-4 text-violet-400" strokeWidth={1.75} />
                Sugerir Desafio
              </h3>
              <button
                type="button"
                onClick={() => setSuggestOpen(false)}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleSuggest} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="challenge-title"
                  className="text-xs font-medium text-zinc-300"
                >
                  Descrição do desafio
                </label>
                <Textarea
                  id="challenge-title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  rows={3}
                  placeholder="Ex: Convencer um estranho a dar uma estrelinha..."
                  className="resize-none rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-300">
                  Dificuldade
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["easy", "medium", "hard"] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setNewDifficulty(level)}
                      className={cn(
                        "rounded-xl border py-2 text-xs font-semibold transition-colors",
                        newDifficulty === level
                          ? DIFFICULTY_META[level].className
                          : "border-zinc-800 bg-zinc-950 text-zinc-400"
                      )}
                    >
                      {DIFFICULTY_META[level].label}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                disabled={suggesting}
                className="h-11 w-full rounded-xl bg-violet-500 text-sm font-semibold text-zinc-50 hover:bg-violet-600"
              >
                {suggesting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Adicionar ao banco"
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
