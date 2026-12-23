"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Plus, Quote, Sparkles, User } from "lucide-react";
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
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-zinc-800 bg-zinc-950/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1.5">
        <Link
          href="/"
          prefetch={true}
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition-colors",
            isActive("/")
              ? "text-pink-400"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <Home className="size-5" strokeWidth={1.75} />
          <span>Feed</span>
        </Link>

        <Link
          href="/quotes"
          prefetch={true}
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition-colors",
            isActive("/quotes")
              ? "text-pink-400"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <Quote className="size-5" strokeWidth={1.75} />
          <span>Pérolas</span>
        </Link>

        <Link
          href="/events/new"
          prefetch={true}
          aria-label="Novo Rolê"
          className="flex flex-col items-center justify-center"
        >
          <span
            className={cn(
              "flex h-11 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 text-zinc-50 shadow-lg shadow-pink-500/25 transition-transform active:scale-95",
              isActive("/events/new") && "ring-2 ring-pink-300"
            )}
          >
            <Plus className="size-6 stroke-[2.5]" />
          </span>
        </Link>

        <Link
          href="/wrapped"
          prefetch={true}
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition-colors",
            isActive("/wrapped")
              ? "text-pink-400"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <Sparkles className="size-5" strokeWidth={1.75} />
          <span>Wrapped</span>
        </Link>

        <Link
          href="/profile"
          prefetch={true}
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition-colors",
            isActive("/profile")
              ? "text-pink-400"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <User className="size-5" strokeWidth={1.75} />
          <span>Perfil</span>
        </Link>
      </div>
    </nav>
  );
}
