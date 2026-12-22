"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Flame, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  convertPollToEventAction,
  votePollOptionAction,
} from "@/app/polls/actions";
import { NewPollDialog } from "./NewPollDialog";

export type OpenPollData = {
  id: string;
  title: string;
  options: Array<{
    id: string;
    label: string;
    votes: string[];
  }>;
};

export function BoraSection({
  openPolls,
  currentUserId,
}: {
  openPolls: OpenPollData[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleVote = (pollId: string, optionId: string) => {
    startTransition(async () => {
      const res = await votePollOptionAction(pollId, optionId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      router.refresh();
    });
  };

  const handleConvert = (pollId: string) => {
    startTransition(async () => {
      const res = await convertPollToEventAction(pollId);
      if (res?.error) {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Linha do tempo
        </span>
        <NewPollDialog />
      </div>

      {openPolls.map((poll) => {
        const totalVotes = poll.options.reduce(
          (sum, opt) => sum + opt.votes.length,
          0
        );

        return (
          <div
            key={poll.id}
            className="space-y-3 rounded-2xl border border-violet-500/35 bg-gradient-to-br from-violet-950/35 via-zinc-900/90 to-zinc-900/80 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="size-4 text-violet-400" strokeWidth={2} />
                <h2 className="text-sm font-bold text-zinc-50">{poll.title}</h2>
              </div>
              <span className="text-[11px] text-zinc-400">
                {totalVotes} {totalVotes === 1 ? "voto" : "votos"}
              </span>
            </div>

            <div className="space-y-2">
              {poll.options.map((opt) => {
                const count = opt.votes.length;
                const pct =
                  totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                const voted = opt.votes.includes(currentUserId);

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleVote(poll.id, opt.id)}
                    className={cn(
                      "relative w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-colors",
                      voted
                        ? "border-violet-500/60 bg-zinc-950"
                        : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                    )}
                  >
                    <div
                      className={cn(
                        "pointer-events-none absolute inset-y-0 left-0 transition-all duration-300",
                        voted ? "bg-violet-500/25" : "bg-zinc-800/60"
                      )}
                      style={{ width: `${pct}%` }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-zinc-100">
                        {voted && (
                          <Check
                            className="size-3.5 text-violet-300"
                            strokeWidth={2.5}
                          />
                        )}
                        {opt.label}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-zinc-300">
                        {pct}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              disabled={isPending}
              onClick={() => handleConvert(poll.id)}
              className="h-9 w-full rounded-xl bg-violet-500 text-xs font-semibold text-zinc-50 hover:bg-violet-600"
            >
              {isPending ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <ArrowRight className="mr-1.5 size-3.5" strokeWidth={2} />
              )}
              Fechar e Virar Rolê
            </Button>
          </div>
        );
      })}
    </div>
  );
}
