"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Role ErrorBoundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-[65dvh] flex-col items-center justify-center px-4 text-center">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <AlertTriangle className="size-7" strokeWidth={1.75} />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-bold tracking-tight text-zinc-50">
            Algo deu errado por aqui
          </h1>
          <p className="text-sm text-zinc-400">
            Não foi possível carregar esta tela agora. Tente novamente ou volte
            para o início.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <Button
            type="button"
            onClick={() => reset()}
            className="h-11 w-full rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-sm font-semibold text-zinc-50 hover:from-pink-600 hover:to-rose-600"
          >
            <RotateCcw className="mr-2 size-4" strokeWidth={1.75} />
            Tentar novamente
          </Button>

          <Link
            href="/"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-zinc-50"
          >
            <Home className="size-4" strokeWidth={1.75} />
            Voltar para o início
          </Link>
        </div>
      </div>
    </div>
  );
}
