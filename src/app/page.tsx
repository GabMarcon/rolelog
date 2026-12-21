import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EventFeed } from "@/components/events/EventFeed";
import type { EventCardData, ProfileSummary } from "@/lib/events";

export default async function HomePage() {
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
        url,
        type
      )
    `
    )
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false });

  const events: EventCardData[] = (rawEvents ?? []).map((row) => {
    const participantsRaw = Array.isArray(row.event_participants)
      ? row.event_participants
      : [];
    const mediaRaw = Array.isArray(row.media) ? row.media : [];

    return {
      id: row.id,
      event_type: row.event_type as EventCardData["event_type"],
      title: row.title,
      description: row.description,
      event_date: row.event_date,
      end_date: row.end_date,
      location_name: row.location_name,
      vibe_tags: row.vibe_tags ?? [],
      soundtrack_url: row.soundtrack_url,
      reveal_at: row.reveal_at,
      created_by: row.created_by,
      created_at: row.created_at,
      participants: participantsRaw.map((p) => {
        const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
        return {
          id: p.id,
          event_id: p.event_id,
          user_id: p.user_id,
          guest_name: p.guest_name,
          status: p.status as EventCardData["participants"][number]["status"],
          profile: (prof ?? null) as ProfileSummary | null,
        };
      }),
      media: mediaRaw.map((m) => ({
        id: m.id,
        url: m.url,
        type: m.type as "image" | "video",
      })),
    };
  });

  return <EventFeed events={events} />;
}
