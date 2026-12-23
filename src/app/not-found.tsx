import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[65dvh] flex-col items-center justify-center px-4 text-center">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-pink-500/30 bg-pink-500/10 text-pink-400">
          <Compass className="size-7" strokeWidth={1.75} />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-pink-400">
            Erro 404
          </p>
          <h1 className="text-lg font-bold tracking-tight text-zinc-50">
            Rolê não encontrado
          </h1>
          <p className="text-sm text-zinc-400">
            O endereço que você tentou abrir não existe ou foi removido do
            grupo.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-sm font-semibold text-zinc-50 shadow-lg shadow-pink-500/20 transition-opacity hover:opacity-95"
        >
          <Home className="size-4" strokeWidth={1.75} />
          Voltar para o início
        </Link>
      </div>
    </div>
  );
}
