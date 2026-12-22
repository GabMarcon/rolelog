"use client";

import "leaflet/dist/leaflet.css";
import { useMemo, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import {
  ArrowRight,
  Calendar,
  MapPin,
  Plane,
  Sparkles,
  X,
} from "lucide-react";
import {
  formatShortDate,
  formatTripRange,
  type EventType,
} from "@/lib/events";

export type MapEventItem = {
  id: string;
  event_type: EventType;
  title: string;
  event_date: string;
  end_date: string | null;
  location_name: string | null;
  lat: number;
  lng: number;
  coverUrl: string | null;
};

function createPinIcon(eventType: EventType) {
  const isTrip = eventType === "trip";
  const bg = isTrip ? "#0ea5e9" : "#8b5cf6";
  const svg = isTrip
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fafafa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fafafa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>`;

  return L.divIcon({
    className: "rolelog-map-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:12px;background:${bg};border:2px solid #09090b;box-shadow:0 8px 20px rgba(0,0,0,0.45);">${svg}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export default function RoleMap({ events }: { events: MapEventItem[] }) {
  const [selected, setSelected] = useState<MapEventItem | null>(
    events[0] ?? null
  );

  const center = useMemo<[number, number]>(() => {
    if (events.length === 0) return [-23.5505, -46.6333]; // São Paulo fallback
    const avgLat =
      events.reduce((sum, ev) => sum + ev.lat, 0) / events.length;
    const avgLng =
      events.reduce((sum, ev) => sum + ev.lng, 0) / events.length;
    return [avgLat, avgLng];
  }, [events]);

  const roleIcon = useMemo(() => createPinIcon("role"), []);
  const tripIcon = useMemo(() => createPinIcon("trip"), []);

  return (
    <div className="relative h-[68dvh] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
      <MapContainer
        center={center}
        zoom={events.length > 0 ? 10 : 4}
        scrollWheelZoom
        className="z-0 size-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {events.map((ev) => (
          <Marker
            key={ev.id}
            position={[ev.lat, ev.lng]}
            icon={ev.event_type === "trip" ? tripIcon : roleIcon}
            eventHandlers={{
              click: () => setSelected(ev),
            }}
          />
        ))}
      </MapContainer>

      {/* Card flutuante do evento selecionado */}
      {selected && (
        <div className="absolute inset-x-3 bottom-3 z-[400] overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/95 p-3 shadow-2xl backdrop-blur-md">
          <div className="flex items-start gap-3">
            {selected.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selected.coverUrl}
                alt={selected.title}
                className="size-16 shrink-0 rounded-xl border border-zinc-800 object-cover"
              />
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-violet-400">
                {selected.event_type === "trip" ? (
                  <Plane className="size-6 text-sky-400" strokeWidth={1.75} />
                ) : (
                  <Sparkles className="size-6" strokeWidth={1.75} />
                )}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="truncate text-sm font-semibold text-zinc-50">
                  {selected.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Fechar card"
                  className="text-zinc-400 hover:text-zinc-100"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              </div>

              {selected.location_name && (
                <p className="flex items-center gap-1 truncate text-xs text-zinc-400">
                  <MapPin className="size-3 shrink-0" strokeWidth={1.75} />
                  {selected.location_name}
                </p>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="flex items-center gap-1 text-[11px] text-zinc-400">
                  <Calendar className="size-3" strokeWidth={1.75} />
                  {selected.event_type === "trip"
                    ? formatTripRange(selected.event_date, selected.end_date)
                    : formatShortDate(selected.event_date)}
                </span>

                <Link
                  href={`/events/${selected.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-500 px-2.5 py-1 text-[11px] font-semibold text-zinc-50 hover:bg-violet-600"
                >
                  Abrir álbum
                  <ArrowRight className="size-3" strokeWidth={2} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
