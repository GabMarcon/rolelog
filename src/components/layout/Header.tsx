"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gamepad2, Map, Trophy, User } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function Header() {
  const pathname = usePathname();

  if (pathname === "/login") {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-md items-center justify-between px-4">
        <Link
          href="/"
          aria-label="Role — Início"
          className="flex items-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/role_horizontal.png"
            alt="Role"
            className="h-7 w-auto rounded-md object-contain mix-blend-lighten"
          />
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/awards"
            aria-label="Oscar do Grupo"
            className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition-colors hover:border-amber-500/50 hover:text-amber-300"
          >
            <Trophy className="size-4" strokeWidth={1.75} />
          </Link>

          <Link
            href="/games"
            aria-label="Minigames"
            className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition-colors hover:border-violet-500/50 hover:text-violet-300"
          >
            <Gamepad2 className="size-4" strokeWidth={1.75} />
          </Link>

          <Link
            href="/map"
            aria-label="Mapa dos Rolês"
            className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition-colors hover:border-violet-500/50 hover:text-violet-300"
          >
            <Map className="size-4" strokeWidth={1.75} />
          </Link>

          <Link
            href="/profile"
            aria-label="Perfil"
            className="rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <Avatar className="size-8 border border-zinc-800 bg-zinc-900">
              <AvatarFallback className="bg-zinc-900 text-zinc-300">
                <User className="size-4" strokeWidth={1.75} />
              </AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </div>
    </header>
  );
}
