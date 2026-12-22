import Link from "next/link";
import { redirect } from "next/navigation";
import { Map, MapPin, Plane, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { RoleMapClient } from "@/components/map/RoleMapClient";
import type { MapEventItem } from "@/components/map/RoleMap";
import type { EventType } from "@/lib/events";

export default async function MapPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: rawEvents } = await supabase
    .from("events")
    .select(
      `
      id,
      event_type,
      title,
      event_date,
      end_date,
      location_name,
      lat,
      lng,
      media (
        url,
        type
      )
    `
    )
    .not("lat", "is", null)
    .not("lng", "is", null)
    .order("event_date", { ascending: false });

  const events: MapEventItem[] = (rawEvents ?? [])
    .filter(
      (row) => typeof row.lat === "number" && typeof row.lng === "number"
    )
    .map((row) => {
      const mediaList = Array.isArray(row.media) ? row.media : [];
      const firstImage = mediaList.find((m) => m.type === "image");
      return {
        id: row.id,
        event_type: row.event_type as EventType,
        title: row.title,
        event_date: row.event_date,
        end_date: row.end_date,
        location_name: row.location_name,
        lat: row.lat as number,
        lng: row.lng as number,
        coverUrl: (firstImage?.url as string | undefined) ?? null,
      };
    });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-50">
            <Map className="size-5 text-violet-400" strokeWidth={1.75} />
            Mapa dos Rolês
          </h1>
          <p className="text-sm text-zinc-400">
            {events.length}{" "}
            {events.length === 1 ? "local marcado" : "locais marcados"} pelo
            grupo.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5 text-violet-400" strokeWidth={2} />
            Rolê
          </span>
          <span className="inline-flex items-center gap-1">
            <Plane className="size-3.5 text-sky-400" strokeWidth={2} />
            Viagem
          </span>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
            <Map className="size-6" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-zinc-100">
            Nenhum pino no mapa ainda
          </h2>
          <p className="mt-1 max-w-xs text-xs text-zinc-400">
            Ao criar ou editar um rolê/viagem, use o botão de busca no campo de
            local para marcar o ponto no mapa.
          </p>
          <Link
            href="/events/new"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-violet-500 px-4 text-sm font-semibold text-zinc-50 hover:bg-violet-600"
          >
            <Plus className="mr-1.5 size-4" strokeWidth={2} />
            Registrar com local
          </Link>
        </div>
      ) : (
        <RoleMapClient events={events} />
      )}
    </div>
  );
}
