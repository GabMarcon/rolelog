import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  EventForm,
  type EventFormInitialData,
} from "@/components/events/EventForm";
import type { EventType, ProfileSummary } from "@/lib/events";

export default async function EditEventPage({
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

  const [{ data: event }, { data: profiles }] = await Promise.all([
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
        lat,
        lng,
        vibe_tags,
        soundtrack_url,
        reveal_at,
        event_participants (
          user_id,
          guest_name
        )
      `
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id, name, nickname, avatar_url")
      .order("nickname", { ascending: true }),
  ]);

  if (!event) {
    notFound();
  }

  const participants = Array.isArray(event.event_participants)
    ? event.event_participants
    : [];

  const initialData: EventFormInitialData = {
    id: event.id,
    event_type: event.event_type as EventType,
    title: event.title,
    description: event.description,
    event_date: event.event_date,
    end_date: event.end_date,
    location_name: event.location_name,
    lat: typeof event.lat === "number" ? event.lat : null,
    lng: typeof event.lng === "number" ? event.lng : null,
    vibe_tags: event.vibe_tags ?? [],
    soundtrack_url: event.soundtrack_url,
    reveal_at: event.reveal_at,
    participant_ids: participants
      .map((p) => p.user_id)
      .filter((uid): uid is string => Boolean(uid)),
    guest_names: participants
      .map((p) => p.guest_name)
      .filter((g): g is string => Boolean(g)),
  };

  return (
    <div className="space-y-4">
      <Link
        href={`/events/${event.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
      >
        <ArrowLeft className="size-3.5" strokeWidth={2} />
        Voltar ao registro
      </Link>

      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-50">
          Editar registro
        </h1>
        <p className="text-sm text-zinc-400">
          Atualize os detalhes, participantes ou datas deste registro.
        </p>
      </div>

      <EventForm
        profiles={(profiles ?? []) as ProfileSummary[]}
        currentUserId={user.id}
        initialData={initialData}
      />
    </div>
  );
}
