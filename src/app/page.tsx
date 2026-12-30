import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EventFeed } from "@/components/events/EventFeed";
import {
  OnThisDayCard,
  type OnThisDayMemory,
} from "@/components/events/OnThisDayCard";
import {
  BoraSection,
  type OpenPollData,
} from "@/components/polls/BoraSection";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { PendingDebtsSection } from "@/components/expenses/PendingDebtsSection";
import { getUserPendingDebts } from "@/lib/pending-debts";
import type { EventCardData, ProfileSummary } from "@/lib/events";

function findOnThisDayMemory(events: EventCardData[]): OnThisDayMemory | null {
  const now = new Date();
  const todayParts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "America/Sao_Paulo",
  })
    .format(now)
    .split("-")
    .map(Number);

  const [curY, curM, curD] = todayParts;

  for (const ev of events) {
    const [y, m, d] = ev.event_date.split("-").map(Number);
    if (!y || !m || !d) continue;

    const monthsDiff = (curY - y) * 12 + (curM - m);
    const sameDay = d === curD;

    if (!sameDay || monthsDiff <= 0) continue;

    let label: string | null = null;
    if (m === curM && y < curY) {
      const years = curY - y;
      label = years === 1 ? "Há 1 ano" : `Há ${years} anos`;
    } else if (monthsDiff === 1) {
      label = "Há 1 mês";
    } else if (monthsDiff === 3) {
      label = "Há 3 meses";
    } else if (monthsDiff === 6) {
      label = "Há 6 meses";
    }

    if (label) {
      const firstImg = ev.media.find((item) => item.type === "image");
      return {
        id: ev.id,
        title: ev.title,
        label,
        coverUrl: firstImg?.url ?? null,
      };
    }
  }

  return null;
}

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: rawEvents }, { data: rawPolls }, pendingDebts] =
    await Promise.all([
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
        url,
        type
      )
    `
      )
      .order("event_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("polls")
      .select(
        `
        id,
        title,
        poll_options (
          id,
          label,
          votes
        )
      `
      )
      .eq("status", "open")
      .order("created_at", { ascending: false }),
    getUserPendingDebts(user.id),
  ]);

  const openPolls: OpenPollData[] = (rawPolls ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    options: (Array.isArray(p.poll_options) ? p.poll_options : []).map(
      (opt) => ({
        id: opt.id,
        label: opt.label,
        votes: Array.isArray(opt.votes) ? (opt.votes as string[]) : [],
      })
    ),
  }));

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

  const memory = findOnThisDayMemory(events);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight text-zinc-50">Feed</h1>
        <RefreshButton label="Atualizar feed" />
      </div>
      <PendingDebtsSection summary={pendingDebts} variant="feed" />
      <BoraSection openPolls={openPolls} currentUserId={user.id} />
      {memory && <OnThisDayCard memory={memory} />}
      <EventFeed events={events} />
    </div>
  );
}
