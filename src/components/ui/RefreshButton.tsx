"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export function RefreshButton({
  className,
  label = "Atualizar",
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [spinning, setSpinning] = useState(false);

  const handleRefresh = () => {
    setSpinning(true);
    startTransition(() => {
      router.refresh();
    });
    setTimeout(() => setSpinning(false), 500);
  };

  const active = isPending || spinning;

  return (
    <button
      type="button"
      onClick={handleRefresh}
      disabled={active}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-400 transition-colors hover:border-pink-500/40 hover:text-pink-300 disabled:opacity-60",
        className
      )}
    >
      <RefreshCw
        className={cn("size-3.5", active && "animate-spin text-pink-400")}
        strokeWidth={2}
      />
    </button>
  );
}
