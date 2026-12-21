"use client";

import { useState } from "react";
import Link from "next/link";
import { Compass, Plane, Plus, Sparkles } from "lucide-react";
import { EventCard } from "@/components/events/EventCard";
import type { EventCardData } from "@/lib/events";
import { cn } from "@/lib/utils";

type FilterValue = "all" | "role" | "trip";

export function EventFeed({ events }: { events: EventCardData[] }) {
  const [filter, setFilter] = useState<FilterValue>("all");

  const filtered = events.filter((event) => {
    if (filter === "all") return true;
    return event.event_type === filter;
  });

  return (
    <div className="space-y-4">
      {/* Filtro rápido */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1">
        {(
          [
            { value: "all", label: "Todos" },
            { value: "role", label: "Rolês" },
            { value: "trip", label: "Viagens" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors",
              filter === tab.value
                ? "bg-violet-500 text-zinc-50"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            {tab.value === "role" && (
              <Sparkles className="size-3.5" strokeWidth={1.75} />
            )}
            {tab.value === "trip" && (
              <Plane className="size-3.5" strokeWidth={1.75} />
            )}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista ou Empty State */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
            <Compass className="size-6" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-zinc-100">
            {filter === "trip"
              ? "Nenhuma viagem registrada"
              : filter === "role"
                ? "Nenhum rolê registrado"
                : "Nenhum registro ainda"}
          </h2>
          <p className="mt-1 max-w-xs text-xs text-zinc-400">
            Crie o primeiro registro para começar a montar a linha do tempo e o
            álbum privado do grupo.
          </p>
          <Link
            href="/events/new"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-violet-500 px-4 text-sm font-semibold text-zinc-50 transition-colors hover:bg-violet-600"
          >
            <Plus className="mr-1.5 size-4" strokeWidth={2} />
            Criar primeiro rolê
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
