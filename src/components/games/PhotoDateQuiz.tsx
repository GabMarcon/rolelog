"use client";

import { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Flame,
  RefreshCw,
  Trophy,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PhotoQuizItem = {
  id: string;
  url: string;
  eventId: string;
  eventLabel: string;
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildPhotoRound(photos: PhotoQuizItem[], allEventLabels: string[]) {
  const picked = photos[Math.floor(Math.random() * photos.length)];
  const distractors = shuffle(
    allEventLabels.filter((lbl) => lbl !== picked.eventLabel)
  ).slice(0, 3);
  const options = shuffle([picked.eventLabel, ...distractors]);
  return { photo: picked, options };
}

export function PhotoDateQuiz({
  photos,
  allEventLabels,
}: {
  photos: PhotoQuizItem[];
  allEventLabels: string[];
}) {
  const [round, setRound] = useState<ReturnType<typeof buildPhotoRound> | null>(
    null
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (photos.length > 0 && allEventLabels.length >= 2) {
      setRound(buildPhotoRound(photos, allEventLabels));
    }
  }, [photos, allEventLabels]);

  if (photos.length === 0 || allEventLabels.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center">
        <Camera className="size-8 text-zinc-600" strokeWidth={1.5} />
        <p className="mt-3 text-sm font-semibold text-zinc-200">
          Fotos insuficientes para jogar
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          Suba fotos em pelo menos 2 rolês/viagens já revelados para desbloquear
          este minigame.
        </p>
      </div>
    );
  }

  if (!round) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-2xl bg-zinc-900/60" />
        <div className="h-56 animate-pulse rounded-2xl bg-zinc-900/60" />
      </div>
    );
  }

  const handleAnswer = (option: string) => {
    if (selected !== null) return;
    setSelected(option);
    if (option === round.photo.eventLabel) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  const nextRound = () => {
    setRound(buildPhotoRound(photos, allEventLabels));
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

      {/* Foto */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={round.photo.url}
          alt="De quando foi esta foto?"
          className="max-h-72 w-full object-contain"
        />
      </div>

      {/* Opções */}
      <div className="grid grid-cols-1 gap-2">
        {round.options.map((option) => {
          const isChosen = selected === option;
          const isCorrect = option === round.photo.eventLabel;
          const revealed = selected !== null;

          return (
            <button
              key={option}
              type="button"
              disabled={revealed}
              onClick={() => handleAnswer(option)}
              className={cn(
                "flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-xs font-semibold transition-all",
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
              <span className="pr-2">{option}</span>
              {revealed && isCorrect && (
                <CheckCircle2
                  className="size-4 shrink-0 text-emerald-400"
                  strokeWidth={2}
                />
              )}
              {revealed && isChosen && !isCorrect && (
                <XCircle
                  className="size-4 shrink-0 text-red-400"
                  strokeWidth={2}
                />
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
          Próxima foto
        </Button>
      )}
    </div>
  );
}
