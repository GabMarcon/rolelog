import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  MapPin,
  Music,
  Plane,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import {
  formatShortDate,
  formatTripRange,
  type EventParticipantItem,
  type EventType,
  type MediaInteractionItem,
  type MediaItem,
  type ProfileSummary,
} from "@/lib/events";
import { EventParticipantsBar } from "@/components/events/EventParticipantsBar";
import { EventHeaderActions } from "@/components/events/EventHeaderActions";
import {
  EventChallenges,
  type EventChallengeItem,
} from "@/components/events/EventChallenges";
import { MediaGallery } from "@/components/events/MediaGallery";
import type { CustomStickerItem } from "@/app/stickers/actions";
import { cn } from "@/lib/utils";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: event },
    { data: currentProfile },
    { data: stickersRaw },
    { data: eventChallengesRaw },
  ] = await Promise.all([
    supabase
      .from("events")
      .select(
        `
        id,
        event_type,
        title,
        description,
        event_date,
        end_date,
        location_name,
        vibe_tags,
        soundtrack_url,
        reveal_at,
        created_by,
        created_at,
        event_participants (
          id,
          event_id,
          user_id,
          guest_name,
          status,
          profiles:user_id (
            id,
            name,
            nickname,
            avatar_url
          )
        ),
        media (
          id,
          event_id,
          user_id,
          url,
          type,
          caption,
          created_at,
          profiles:user_id (
            id,
            name,
            nickname,
            avatar_url
          ),
          interactions (
            id,
            media_id,
            user_id,
            type,
            content,
            created_at,
            profiles:user_id (
              id,
              name,
              nickname,
              avatar_url
            )
          )
        )
      `
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id, name, nickname, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("custom_stickers")
      .select("id, name, url")
      .order("created_at", { ascending: false }),
    supabase
      .from("event_challenges")
      .select(
        `
        id,
        user_id,
        title,
        status,
        created_at,
        profiles:user_id (
          id,
          name,
          nickname,
          avatar_url
        ),
        challenge:challenge_id (
          difficulty
        )
      `
      )
      .eq("event_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!event) {
    notFound();
  }

  const eventType = event.event_type as EventType;
  const isTrip = eventType === "trip";

  const participants: EventParticipantItem[] = (
    Array.isArray(event.event_participants) ? event.event_participants : []
  ).map((p) => {
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    return {
      id: p.id,
      event_id: p.event_id,
      user_id: p.user_id,
      guest_name: p.guest_name,
      status: p.status as EventParticipantItem["status"],
      profile: (prof ?? null) as ProfileSummary | null,
    };
  });

  const media: MediaItem[] = (Array.isArray(event.media) ? event.media : [])
    .map((m) => {
      const uploader = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      const interactionsRaw = Array.isArray(m.interactions)
        ? m.interactions
        : [];
      const interactions: MediaInteractionItem[] = interactionsRaw.map((i) => {
        const iProf = Array.isArray(i.profiles) ? i.profiles[0] : i.profiles;
        return {
          id: i.id,
          media_id: i.media_id,
          user_id: i.user_id,
          type: i.type as "comment" | "reaction",
          content: i.content,
          created_at: i.created_at,
          profile: (iProf ?? null) as ProfileSummary | null,
        };
      });

      return {
        id: m.id,
        event_id: m.event_id,
        user_id: m.user_id,
        url: m.url,
        type: m.type as "image" | "video",
        caption: m.caption,
        created_at: m.created_at,
        profile: (uploader ?? null) as ProfileSummary | null,
        interactions,
      };
    })
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

  const userProfile: ProfileSummary = (currentProfile as ProfileSummary) ?? {
    id: user.id,
    name: (user.user_metadata?.name as string) ?? "Membro",
    nickname: (user.user_metadata?.nickname as string) ?? "Membro",
    avatar_url: null,
  };

  const eventChallenges: EventChallengeItem[] = (eventChallengesRaw ?? []).map(
    (row) => {
      const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      const ch = Array.isArray(row.challenge)
        ? row.challenge[0]
        : row.challenge;
      return {
        id: row.id,
        user_id: row.user_id,
        title: row.title,
        status: row.status as EventChallengeItem["status"],
        difficulty:
          ((ch?.difficulty as EventChallengeItem["difficulty"]) ?? "medium"),
        created_at: row.created_at,
        profile: (prof ?? null) as ProfileSummary | null,
      };
    }
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
        >
          <ArrowLeft className="size-3.5" strokeWidth={2} />
          Voltar ao feed
        </Link>

        <EventHeaderActions
          eventId={event.id}
          eventTitle={event.title}
          isCreator={event.created_by === user.id}
        />
      </div>

      {/* Cabeçalho do evento */}
      <section
        className={cn(
          "space-y-3 rounded-2xl border p-4",
          isTrip
            ? "border-sky-500/35 bg-gradient-to-br from-sky-950/35 via-zinc-900/90 to-zinc-900/80"
            : "border-zinc-800 bg-zinc-900/80"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          {isTrip ? (
            <Badge className="gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300 hover:bg-sky-500/15">
              <Plane className="size-3" strokeWidth={2} />
              Viagem
            </Badge>
          ) : (
            <Badge className="gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-300 hover:bg-violet-500/15">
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

        <h1 className="text-xl font-bold tracking-tight text-zinc-50">
          {event.title}
        </h1>

        {event.location_name && (
          <p className="flex items-center gap-1.5 text-xs text-zinc-300">
            <MapPin className="size-3.5 text-zinc-400" strokeWidth={1.75} />
            {event.location_name}
          </p>
        )}

        {event.description && (
          <p className="text-sm leading-relaxed text-zinc-300">
            {event.description}
          </p>
        )}

        {event.vibe_tags && event.vibe_tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {event.vibe_tags.map((tag: string) => (
              <span
                key={tag}
                className="rounded-full bg-zinc-800/90 px-2.5 py-0.5 text-[11px] text-zinc-300"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {event.soundtrack_url && (
          <a
            href={event.soundtrack_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-violet-300 hover:border-violet-500/40"
          >
            <Music className="size-3.5" strokeWidth={1.75} />
            Ouvir trilha sonora
            <ExternalLink className="size-3 text-zinc-500" strokeWidth={1.75} />
          </a>
        )}
      </section>

      {/* Participantes com alternância attended / flaked */}
      <EventParticipantsBar
        eventId={event.id}
        initialParticipants={participants}
      />

      {/* Desafios do Rolê */}
      <EventChallenges
        eventId={event.id}
        currentUserId={user.id}
        challenges={eventChallenges}
      />

      {/* Galeria + Upload + Modal */}
      <MediaGallery
        eventId={event.id}
        eventType={eventType}
        revealAt={event.reveal_at}
        media={media}
        currentUserId={user.id}
        currentUserProfile={userProfile}
        stickers={(stickersRaw ?? []) as CustomStickerItem[]}
      />
    </div>
  );
}
