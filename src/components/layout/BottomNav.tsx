"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Plus, Quote, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();

  if (pathname === "/login") {
    return null;
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-md border-t border-zinc-800 bg-zinc-950/80 backdrop-blur-md"
    >
      <div className="grid h-16 grid-cols-4 items-center px-2">
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-medium transition-colors",
            isActive("/")
              ? "text-violet-400"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <Home className="size-5" />
          <span>Feed</span>
        </Link>

        <Link
          href="/quotes"
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-medium transition-colors",
            isActive("/quotes")
              ? "text-violet-400"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <Quote className="size-5" />
          <span>Pérolas</span>
        </Link>

        <Link
          href="/events/new"
          aria-label="Novo Rolê"
          className="flex flex-col items-center justify-center"
        >
          <span
            className={cn(
              "flex h-11 w-14 items-center justify-center rounded-2xl bg-violet-500 text-zinc-50 shadow-lg shadow-violet-500/25 transition-transform active:scale-95",
              isActive("/events/new") && "ring-2 ring-violet-300"
            )}
          >
            <Plus className="size-6 stroke-[2.5]" />
          </span>
        </Link>

        <Link
          href="/wrapped"
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-medium transition-colors",
            isActive("/wrapped")
              ? "text-violet-400"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <Sparkles className="size-5" />
          <span>Wrapped</span>
        </Link>
      </div>
    </nav>
  );
}
