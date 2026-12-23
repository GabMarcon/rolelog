"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Database, HardDrive, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type StorageStatsResponse = {
  r2: {
    totalBytes: number;
    limitBytes: number;
    percent: number;
    fileCount: number;
    breakdown: {
      photosBytes: number;
      videosBytes: number;
      stickersBytes: number;
      avatarsBytes: number;
    };
  };
  db: {
    totalBytes: number;
    limitBytes: number;
    percent: number;
  };
};

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getBarColor(percent: number): string {
  if (percent >= 95) return "bg-red-500";
  if (percent >= 80) return "bg-amber-400";
  return "bg-gradient-to-r from-pink-500 to-rose-500";
}

export function StorageUsageCard() {
  const [data, setData] = useState<StorageStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/system/storage", {
        cache: isManual ? "no-store" : "default",
      });
      if (!res.ok) {
        throw new Error("Não foi possível carregar o uso.");
      }
      const json = (await res.json()) as StorageStatsResponse;
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao carregar armazenamento."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadStats(false);
  }, [loadStats]);

  const showWarning =
    data !== null && (data.r2.percent >= 80 || data.db.percent >= 80);

  return (
    <Card className="rounded-2xl border-zinc-800 bg-zinc-900/80">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <HardDrive className="size-4 text-pink-400" strokeWidth={1.75} />
          Armazenamento do Grupo
        </CardTitle>

        <button
          type="button"
          disabled={loading || refreshing}
          onClick={() => void loadStats(true)}
          aria-label="Atualizar uso de armazenamento"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] font-medium text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-50"
        >
          <RefreshCw
            className={cn("size-3", refreshing && "animate-spin")}
            strokeWidth={2}
          />
          Atualizar
        </button>
      </CardHeader>

      <CardContent className="space-y-4">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full rounded-xl bg-zinc-800" />
            <Skeleton className="h-8 w-full rounded-xl bg-zinc-800" />
          </div>
        ) : error || !data ? (
          <p className="text-xs text-zinc-400">
            {error ?? "Indisponível no momento."}
          </p>
        ) : (
          <>
            {/* Barra 1: Cloudflare R2 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-200">
                  Mídias (Cloudflare R2)
                </span>
                <span className="font-mono text-[11px] font-semibold text-zinc-300">
                  {formatBytes(data.r2.totalBytes)} / 10 GB ({data.r2.percent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    getBarColor(data.r2.percent)
                  )}
                  style={{ width: `${Math.max(2, data.r2.percent)}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Fotos: {formatBytes(data.r2.breakdown.photosBytes)} · Vídeos:{" "}
                {formatBytes(data.r2.breakdown.videosBytes)} · Figurinhas:{" "}
                {formatBytes(data.r2.breakdown.stickersBytes)} ·{" "}
                {data.r2.fileCount}{" "}
                {data.r2.fileCount === 1 ? "arquivo" : "arquivos"}
              </p>
            </div>

            {/* Barra 2: Supabase DB */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-zinc-200">
                  <Database
                    className="size-3.5 text-zinc-400"
                    strokeWidth={1.75}
                  />
                  Banco de Dados (Supabase)
                </span>
                <span className="font-mono text-[11px] font-semibold text-zinc-300">
                  {formatBytes(data.db.totalBytes)} / 500 MB ({data.db.percent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    getBarColor(data.db.percent)
                  )}
                  style={{ width: `${Math.max(2, data.db.percent)}%` }}
                />
              </div>
            </div>

            {showWarning && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-200">
                <AlertTriangle className="size-3.5 shrink-0" strokeWidth={2} />
                Atenção: chegando perto do limite gratuito
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
