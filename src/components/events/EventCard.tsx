import Link from "next/link";
import {
  Calendar,
  Film,
  Lock,
  MapPin,
  Plane,
  Sparkles,
  Users,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  formatRevealTime,
  formatShortDate,
  formatTripRange,
  getInitials,
  type EventCardData,
} from "@/lib/events";
import { cn } from "@/lib/utils";

export function EventCard({ event }: { event: EventCardData }) {
  const isTrip = event.event_type === "trip";
  const isLocked =
    event.reveal_at !== null && new Date(event.reveal_at).getTime() > Date.now();

  const members = event.participants.filter(
    (p) => p.user_id && p.status !== "flaked"
  );
  const guests = event.participants.filter(
    (p) => !p.user_id && p.guest_name && p.status !== "flaked"
  );
  const previewMedia = event.media.slice(0, 3);
  const extraMediaCount = Math.max(0, event.media.length - 3);

  return (
    <Link
      href={`/events/${event.id}`}
      className={cn(
        "block rounded-2xl border p-4 transition-colors",
        isTrip
          ? "border-sky-500/35 bg-gradient-to-br from-sky-950/35 via-zinc-900/90 to-zinc-900/80 hover:border-sky-400/60"
          : "border-zinc-800 bg-zinc-900/80 hover:border-zinc-700"
      )}
    >
      {/* Topo: Tipo + Data */}
      <div className="flex items-center justify-between gap-2">
        {isTrip ? (
          <Badge className="gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300 hover:bg-sky-500/15">
            <Plane className="size-3" strokeWidth={2} />
            Viagem
          </Badge>
        ) : (
          <Badge className="gap-1.5 rounded-full border border-pink-500/30 bg-pink-500/15 px-2.5 py-0.5 text-[11px] font-medium text-pink-300 hover:bg-pink-500/15">
            <Sparkles className="size-3" strokeWidth={2} />
            Rolê
          </Badge>
        )}

        <span className="flex items-center gap-1 text-xs font-medium text-zinc-400">
          <Calendar className="size-3.5 text-zinc-500" strokeWidth={1.75} />
          {isTrip
            ? formatTripRange(event.event_date, event.end_date)
            : formatShortDate(event.event_date)}
        </span>
      </div>

      {/* Título e Local */}
      <div className="mt-3 space-y-1">
        <h2 className="text-base font-semibold tracking-tight text-zinc-50">
          {event.title}
        </h2>
        {event.location_name && (
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <MapPin className="size-3.5 shrink-0 text-zinc-500" strokeWidth={1.75} />
            <span className="truncate">{event.location_name}</span>
          </p>
        )}
      </div>

      {/* Grade prévia de mídia (até 3) */}
      {previewMedia.length > 0 && (
        <div className="relative mt-3 overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950">
          <div
            className={cn(
              "grid gap-1",
              previewMedia.length === 1 && "grid-cols-1",
              previewMedia.length === 2 && "grid-cols-2",
              previewMedia.length >= 3 && "grid-cols-3"
            )}
          >
            {previewMedia.map((item, idx) => (
              <div
                key={item.id}
                className={cn(
                  "relative overflow-hidden bg-zinc-900",
                  previewMedia.length === 1 ? "aspect-[16/10]" : "aspect-square"
                )}
              >
                {item.type === "video" ? (
                  <div className="relative size-full">
                    <video
                      src={item.url}
                      muted
                      playsInline
                      preload="metadata"
                      className={cn(
                        "size-full object-cover",
                        isLocked && "scale-110 blur-xl"
                      )}
                    />
                    {!isLocked && (
                      <span className="absolute right-1.5 bottom-1.5 flex size-6 items-center justify-center rounded-full bg-zinc-950/75 text-zinc-100">
                        <Film className="size-3.5" strokeWidth={1.75} />
                      </span>
                    )}
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={event.title}
                    loading="lazy"
                    className={cn(
                      "size-full object-cover",
                      isLocked && "scale-110 blur-xl"
                    )}
                  />
                )}

                {!isLocked && idx === 2 && extraMediaCount > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/65 text-sm font-semibold text-zinc-100">
                    +{extraMediaCount}
                  </div>
                )}
              </div>
            ))}
          </div>

          {isLocked && event.reveal_at && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-zinc-950/55 px-3 text-center backdrop-blur-sm">
              <div className="flex size-9 items-center justify-center rounded-full bg-zinc-900/90 text-pink-400 ring-1 ring-zinc-700">
                <Lock className="size-4" strokeWidth={1.75} />
              </div>
              <p className="text-xs font-medium text-zinc-100">
                Revelação em {formatRevealTime(event.reveal_at)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Rodapé: Participantes + Tags de Vibe */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {members.length > 0 && (
            <div className="flex -space-x-2">
              {members.slice(0, 5).map((participant) => {
                const label =
                  participant.profile?.nickname ||
                  participant.profile?.name ||
                  "Membro";
                return (
                  <Avatar
                    key={participant.id}
                    className="size-6 border-2 border-zinc-900 bg-zinc-800"
                  >
                    {participant.profile?.avatar_url && (
                      <AvatarImage
                        src={participant.profile.avatar_url}
                        alt={label}
                        className="object-cover"
                      />
                    )}
                    <AvatarFallback className="bg-zinc-800 text-[10px] font-semibold text-zinc-200">
                      {getInitials(label)}
                    </AvatarFallback>
                  </Avatar>
                );
              })}
              {members.length > 5 && (
                <span className="flex size-6 items-center justify-center rounded-full border-2 border-zinc-900 bg-zinc-800 text-[10px] font-semibold text-zinc-300">
                  +{members.length - 5}
                </span>
              )}
            </div>
          )}

          {guests.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-400">
              <Users className="size-3 text-zinc-500" strokeWidth={1.75} />+
              {guests.length} {guests.length === 1 ? "convidado" : "convidados"}
            </span>
          )}
        </div>

        {event.vibe_tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {event.vibe_tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-zinc-800/80 px-2 py-0.5 text-[11px] text-zinc-300"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
