import {
  Camera,
  Flame,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/events";
import type { PlayerCardStats } from "@/lib/gamification";
import { cn } from "@/lib/utils";

function StatBar({
  label,
  value,
  icon: Icon,
  barColor,
}: {
  label: string;
  value: number;
  icon: typeof Flame;
  barColor: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="flex items-center gap-1.5 font-medium text-zinc-300">
          <Icon className="size-3 text-zinc-400" strokeWidth={1.75} />
          {label}
        </span>
        <span className="font-mono font-bold text-zinc-100">{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
        <div
          className={cn("h-full rounded-full transition-all", barColor)}
          style={{ width: `${Math.min(100, Math.max(4, value))}%` }}
        />
      </div>
    </div>
  );
}

export function PlayerCard({
  stats,
  compact = false,
}: {
  stats: PlayerCardStats;
  compact?: boolean;
}) {
  const tierGradient =
    stats.overall >= 80
      ? "from-amber-500/25 via-zinc-900 to-pink-950/60 border-amber-400/40"
      : stats.overall >= 60
        ? "from-pink-500/25 via-zinc-900 to-indigo-950/60 border-pink-500/40"
        : "from-zinc-800/70 via-zinc-900 to-zinc-950 border-zinc-800";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-gradient-to-br p-4 shadow-xl",
        tierGradient
      )}
    >
      {/* Cabeçalho: OVR + Avatar + Nome */}
      <div className="flex items-center gap-3.5">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-zinc-950/70 px-3 py-2 text-center">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
            OVR
          </span>
          <span className="font-mono text-3xl leading-none font-black text-zinc-50">
            {stats.overall}
          </span>
        </div>

        <Avatar
          className={cn(
            "border-2 border-white/15 bg-zinc-950",
            compact ? "size-12" : "size-14"
          )}
        >
          {stats.avatarUrl && (
            <AvatarImage
              src={stats.avatarUrl}
              alt={stats.nickname}
              className="object-cover"
            />
          )}
          <AvatarFallback className="bg-pink-500/20 text-sm font-bold text-pink-200">
            {getInitials(stats.nickname)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold tracking-tight text-zinc-50">
            {stats.nickname}
          </h3>
          <p className="truncate text-xs text-zinc-400">{stats.name}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-pink-500/30 bg-pink-500/15 px-2 py-0.5 text-[10px] font-semibold text-pink-200">
              <Zap className="size-3" strokeWidth={2} />
              {stats.challengesCompleted}{" "}
              {stats.challengesCompleted === 1 ? "desafio" : "desafios"} ·{" "}
              {stats.challengePoints} pts
            </span>
            {stats.awards.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                <Trophy className="size-3" strokeWidth={2} />
                {stats.awards.length}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4 Atributos */}
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
        <StatBar
          label="Presença"
          value={stats.attributes.presenca}
          icon={Sparkles}
          barColor="bg-pink-500"
        />
        <StatBar
          label="Paparazzi"
          value={stats.attributes.paparazzi}
          icon={Camera}
          barColor="bg-sky-400"
        />
        <StatBar
          label="Resenha"
          value={stats.attributes.resenha}
          icon={Flame}
          barColor="bg-amber-400"
        />
        <StatBar
          label="Comprom."
          value={stats.attributes.comprometimento}
          icon={ShieldCheck}
          barColor="bg-emerald-400"
        />
      </div>

      {/* Troféus ganhos */}
      {stats.awards.length > 0 && !compact && (
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
          {stats.awards.map((award) => (
            <span
              key={award.id}
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-medium text-amber-200"
            >
              <Trophy className="size-3" strokeWidth={1.75} />
              {award.title}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
