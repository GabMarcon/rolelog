import Link from "next/link";
import { ArrowRight, History } from "lucide-react";

export type OnThisDayMemory = {
  id: string;
  title: string;
  label: string;
  coverUrl: string | null;
};

export function OnThisDayCard({ memory }: { memory: OnThisDayMemory }) {
  return (
    <Link
      href={`/events/${memory.id}`}
      className="flex items-center gap-3 rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-950/50 via-zinc-900/90 to-zinc-900/80 p-3.5 transition-colors hover:border-violet-400/60"
    >
      {memory.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={memory.coverUrl}
          alt={memory.title}
          className="size-12 shrink-0 rounded-xl border border-zinc-800 object-cover"
        />
      ) : (
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
          <History className="size-5" strokeWidth={1.75} />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
          <History className="size-3" strokeWidth={2} />
          Lembrança · {memory.label}
        </p>
        <p className="truncate text-sm font-semibold text-zinc-50">
          {memory.title}
        </p>
      </div>

      <ArrowRight
        className="size-4 shrink-0 text-zinc-400"
        strokeWidth={1.75}
      />
    </Link>
  );
}
