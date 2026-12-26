"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Quote,
  RefreshCw,
  Trophy,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type QuoteQuizItem = {
  id: string;
  content: string;
  authorName: string;
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRound(quotes: QuoteQuizItem[], allAuthors: string[]) {
  const picked = quotes[Math.floor(Math.random() * quotes.length)];
  const distractors = shuffle(
    allAuthors.filter((a) => a !== picked.authorName)
  ).slice(0, 3);
  const options = shuffle([picked.authorName, ...distractors]);
  return { quote: picked, options };
}

export function QuoteQuiz({
  quotes,
  allAuthors,
}: {
  quotes: QuoteQuizItem[];
  allAuthors: string[];
}) {
  const [round, setRound] = useState<ReturnType<typeof buildRound> | null>(
    null
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (quotes.length > 0 && allAuthors.length >= 2) {
      setRound(buildRound(quotes, allAuthors));
    }
  }, [quotes, allAuthors]);

  if (quotes.length === 0 || allAuthors.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center">
        <Quote className="size-8 text-zinc-600" strokeWidth={1.5} />
        <p className="mt-3 text-sm font-semibold text-zinc-200">
          Pérolas insuficientes para jogar
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          Registre pelo menos 1 pérola e tenha 2 ou mais autores no grupo para
          desbloquear este minigame.
        </p>
      </div>
    );
  }

  if (!round) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-2xl bg-zinc-900/60" />
        <div className="h-44 animate-pulse rounded-2xl bg-zinc-900/60" />
      </div>
    );
  }

  const handleAnswer = (option: string) => {
    if (selected !== null) return;
    setSelected(option);
    if (option === round.quote.authorName) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  const nextRound = () => {
    setRound(buildRound(quotes, allAuthors));
    setSelected(null);
  };

  return (
    <div className="space-y-4">
      {/* Placar */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/80 px-4 py-3">
          <span className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Trophy className="size-4 text-amber-400" strokeWidth={1.75} />
            Acertos
          </span>
          <span className="font-mono text-lg font-bold text-zinc-50">
            {score}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/80 px-4 py-3">
          <span className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Flame className="size-4 text-orange-400" strokeWidth={1.75} />
            Sequência
          </span>
          <span className="font-mono text-lg font-bold text-zinc-50">
            {streak}
          </span>
        </div>
      </div>

      {/* Card da Pérola */}
      <div className="relative overflow-hidden rounded-2xl border border-pink-500/30 bg-gradient-to-br from-pink-950/40 via-zinc-900 to-zinc-950 p-6 text-center">
        <Quote
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 -right-2 size-24 text-pink-500/10"
          strokeWidth={1.25}
        />
        <p className="text-[11px] font-semibold uppercase tracking-widest text-pink-300">
          Quem falou isso?
        </p>
        <blockquote className="relative z-10 mt-3 text-lg leading-relaxed font-bold text-zinc-50">
          &ldquo;{round.quote.content}&rdquo;
        </blockquote>
      </div>

      {/* Opções */}
      <div className="grid grid-cols-1 gap-2">
        {round.options.map((option) => {
          const isChosen = selected === option;
          const isCorrect = option === round.quote.authorName;
          const revealed = selected !== null;

          return (
            <button
              key={option}
              type="button"
              disabled={revealed}
              onClick={() => handleAnswer(option)}
              className={cn(
                "flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition-all",
                !revealed &&
                  "border-zinc-800 bg-zinc-900/80 text-zinc-100 hover:border-pink-500/50 hover:bg-zinc-900",
                revealed &&
                  isCorrect &&
                  "border-emerald-500/50 bg-emerald-500/15 text-emerald-200",
                revealed &&
                  isChosen &&
                  !isCorrect &&
                  "border-red-500/50 bg-red-500/15 text-red-200",
                revealed &&
                  !isChosen &&
                  !isCorrect &&
                  "border-zinc-800/60 bg-zinc-950/60 text-zinc-500"
              )}
            >
              <span>{option}</span>
              {revealed && isCorrect && (
                <CheckCircle2
                  className="size-4 text-emerald-400"
                  strokeWidth={2}
                />
              )}
              {revealed && isChosen && !isCorrect && (
                <XCircle className="size-4 text-red-400" strokeWidth={2} />
              )}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <Button
          type="button"
          onClick={nextRound}
          className="h-11 w-full rounded-2xl bg-pink-500 text-sm font-semibold text-zinc-50 hover:bg-pink-600"
        >
          <RefreshCw className="mr-2 size-4" strokeWidth={2} />
          Próxima pérola
        </Button>
      )}
    </div>
  );
}
