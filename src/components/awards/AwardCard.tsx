"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Lock, Plus, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getInitials, type ProfileSummary } from "@/lib/events";
import { cn } from "@/lib/utils";
import {
  createAwardAction,
  revealAwardAction,
  voteAwardAction,
} from "@/app/awards/actions";

export type AwardCardData = {
  id: string;
  title: string;
  category: string;
  period_label: string;
  status: "voting" | "revealed";
  winner: ProfileSummary | null;
  totalVotes: number;
  myVoteNomineeId: string | null;
};

export function AwardCard({
  award,
  profiles,
}: {
  award: AwardCardData;
  profiles: ProfileSummary[];
}) {
  const router = useRouter();
  const [selectedNominee, setSelectedNominee] = useState<string>(
    award.myVoteNomineeId ?? ""
  );
  const [isPending, startTransition] = useTransition();

  const handleVote = (nomineeId: string) => {
    setSelectedNominee(nomineeId);
    startTransition(async () => {
      const res = await voteAwardAction(award.id, nomineeId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Voto secreto registrado.");
      router.refresh();
    });
  };

  const handleReveal = () => {
    startTransition(async () => {
      const res = await revealAwardAction(award.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Vencedor revelado!");
      router.refresh();
    });
  };

  if (award.status === "revealed") {
    const winnerName =
      award.winner?.nickname || award.winner?.name || "Vencedor";
    return (
      <article className="space-y-3 rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-500/20 via-zinc-900 to-zinc-950 p-4">
        <div className="flex items-center justify-between gap-2">
          <Badge className="gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/15">
            <Trophy className="size-3" strokeWidth={2} />
            {award.period_label}
          </Badge>
          <span className="text-[11px] text-zinc-400">
            {award.totalVotes} {award.totalVotes === 1 ? "voto" : "votos"}
          </span>
        </div>

        <h2 className="text-base font-bold text-zinc-50">{award.title}</h2>

        <div className="flex items-center gap-3 rounded-xl border border-amber-400/20 bg-zinc-950/70 p-3">
          <Avatar className="size-11 border border-amber-400/40">
            {award.winner?.avatar_url && (
              <AvatarImage
                src={award.winner.avatar_url}
                alt={winnerName}
                className="object-cover"
              />
            )}
            <AvatarFallback className="bg-amber-500/20 text-xs font-bold text-amber-200">
              {getInitials(winnerName)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Vencedor oficial
            </p>
            <p className="text-base font-extrabold text-zinc-50">
              {winnerName}
            </p>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
      <div className="flex items-center justify-between gap-2">
        <Badge className="gap-1.5 rounded-full border border-pink-500/30 bg-pink-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-pink-300 hover:bg-pink-500/15">
          <Lock className="size-3" strokeWidth={2} />
          Votação · {award.period_label}
        </Badge>
        <span className="text-[11px] text-zinc-400">
          {award.totalVotes} {award.totalVotes === 1 ? "voto" : "votos"}
        </span>
      </div>

      <div>
        <h2 className="text-base font-bold text-zinc-50">{award.title}</h2>
        <p className="text-xs text-zinc-400">
          Toque em um membro para registrar seu voto secreto.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {profiles.map((prof) => {
          const isSelected = selectedNominee === prof.id;
          const label = prof.nickname || prof.name;
          return (
            <button
              key={prof.id}
              type="button"
              disabled={isPending}
              onClick={() => handleVote(prof.id)}
              className={cn(
                "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition-colors",
                isSelected
                  ? "border-pink-500 bg-pink-500/20 text-zinc-50"
                  : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
              )}
            >
              <Avatar className="size-6 border border-zinc-800">
                {prof.avatar_url && (
                  <AvatarImage
                    src={prof.avatar_url}
                    alt={label}
                    className="object-cover"
                  />
                )}
                <AvatarFallback className="bg-zinc-800 text-[10px] font-bold text-zinc-200">
                  {isSelected ? (
                    <Check className="size-3 text-pink-300" strokeWidth={2.5} />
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

      <Button
        type="button"
        variant="outline"
        disabled={isPending || award.totalVotes === 0}
        onClick={handleReveal}
        className="h-9 w-full rounded-xl border-amber-500/35 bg-amber-500/10 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
      >
        {isPending ? (
          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
        ) : (
          <Trophy className="mr-1.5 size-3.5" strokeWidth={2} />
        )}
        Revelar Vencedor
      </Button>
    </article>
  );
}

export function NewAwardDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Geral");
  const [periodLabel, setPeriodLabel] = useState("2026");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createAwardAction({ title, category, periodLabel });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Categoria criada para votação!");
      setTitle("");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-3 py-1.5 text-xs font-semibold text-zinc-50 hover:from-pink-600 hover:to-rose-600"
      >
        <Plus className="size-3.5" strokeWidth={2} />
        Categoria
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-50">
                <Trophy className="size-4 text-amber-400" strokeWidth={1.75} />
                Nova Categoria
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="award-title"
                  className="text-xs font-medium text-zinc-300"
                >
                  Nome do prêmio
                </label>
                <Input
                  id="award-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Ex: MVP do Churrasco, Pior Decisão"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="award-category"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Tipo
                  </label>
                  <Input
                    id="award-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Ex: Rolê, Viagem"
                    className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="award-period"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Período
                  </label>
                  <Input
                    id="award-period"
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    placeholder="Ex: 2026, 2º Sem"
                    className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="h-11 w-full rounded-xl bg-pink-500 text-sm font-semibold text-zinc-50 hover:bg-pink-600"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Criando...
                  </>
                ) : (
                  "Abrir votação"
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
