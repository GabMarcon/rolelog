import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  getWrappedStats,
  type WrappedPeriodType,
} from "@/lib/wrapped";
import { WrappedStories } from "@/components/wrapped/WrappedStories";
import { cn } from "@/lib/utils";

const PERIOD_OPTIONS: Array<{ value: WrappedPeriodType; label: string }> = [
  { value: "monthly", label: "Mensal" },
  { value: "quarterly", label: "Trimestral" },
  { value: "semiannual", label: "Semestral" },
  { value: "annual", label: "Anual" },
];

function parsePeriodType(raw?: string): WrappedPeriodType {
  if (
    raw === "monthly" ||
    raw === "quarterly" ||
    raw === "semiannual" ||
    raw === "annual"
  ) {
    return raw;
  }
  return "monthly";
}

function parseReferenceDate(raw?: string): Date {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const parsed = new Date(`${raw}T12:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function shiftReferenceDate(
  date: Date,
  period: WrappedPeriodType,
  direction: -1 | 1
): string {
  const d = new Date(date.getTime());
  if (period === "monthly") d.setUTCMonth(d.getUTCMonth() + direction);
  else if (period === "quarterly")
    d.setUTCMonth(d.getUTCMonth() + direction * 3);
  else if (period === "semiannual")
    d.setUTCMonth(d.getUTCMonth() + direction * 6);
  else d.setUTCFullYear(d.getUTCFullYear() + direction);

  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-15`;
}

export default async function WrappedPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; ref?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const periodType = parsePeriodType(params.period);
  const referenceDate = parseReferenceDate(params.ref);

  const stats = await getWrappedStats(periodType, referenceDate);

  const prevRef = shiftReferenceDate(referenceDate, periodType, -1);
  const nextRef = shiftReferenceDate(referenceDate, periodType, 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-50">
            <Sparkles className="size-5 text-violet-400" strokeWidth={1.75} />
            Retrospectiva
          </h1>
          <p className="text-sm text-zinc-400">
            Estatísticas e destaques do grupo no período.
          </p>
        </div>
      </div>

      {/* Seletor de tipo de período */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1">
        {PERIOD_OPTIONS.map((opt) => (
          <Link
            key={opt.value}
            href={`/wrapped?period=${opt.value}`}
            className={cn(
              "rounded-xl py-2 text-center text-xs font-semibold transition-colors",
              periodType === opt.value
                ? "bg-violet-500 text-zinc-50"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            {opt.label}
          </Link>
        ))}
      </div>

      {/* Navegador de período */}
      <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/80 px-3 py-2">
        <Link
          href={`/wrapped?period=${periodType}&ref=${prevRef}`}
          aria-label="Período anterior"
          className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-zinc-50"
        >
          <ChevronLeft className="size-4" strokeWidth={2} />
        </Link>

        <span className="text-sm font-semibold text-zinc-100">
          {stats.periodLabel}
        </span>

        <Link
          href={`/wrapped?period=${periodType}&ref=${nextRef}`}
          aria-label="Próximo período"
          className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-zinc-50"
        >
          <ChevronRight className="size-4" strokeWidth={2} />
        </Link>
      </div>

      <WrappedStories stats={stats} />
    </div>
  );
}
