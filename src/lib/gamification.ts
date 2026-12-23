import { createClient } from "@/lib/supabase/server";

export type PlayerAward = {
  id: string;
  title: string;
  category: string;
  period_label: string;
};

export type PlayerCardStats = {
  userId: string;
  name: string;
  nickname: string;
  avatarUrl: string | null;
  overall: number;
  attributes: {
    presenca: number;
    paparazzi: number;
    resenha: number;
    comprometimento: number;
  };
  challengesCompleted: number;
  challengesFailed: number;
  challengePoints: number;
  awards: PlayerAward[];
};

function clampAttr(value: number): number {
  return Math.max(0, Math.min(99, Math.round(value)));
}

export async function getAllPlayerCardStats(): Promise<PlayerCardStats[]> {
  const supabase = await createClient();

  const [
    { data: profilesRaw },
    { data: eventsRaw },
    { data: participantsRaw },
    { data: mediaRaw },
    { data: interactionsRaw },
    { data: eventCommentsRaw },
    { data: quotesRaw },
    { data: challengesRaw },
    { data: awardsRaw },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, name, nickname, avatar_url, created_at")
      .order("nickname", { ascending: true }),
    supabase.from("events").select("id, event_date"),
    supabase.from("event_participants").select("event_id, user_id, status"),
    supabase.from("media").select("user_id"),
    supabase.from("interactions").select("user_id"),
    supabase.from("event_comments").select("user_id"),
    supabase.from("quotes").select("submitted_by"),
    supabase.from("event_challenges").select("user_id, status, difficulty, points"),
    supabase
      .from("awards")
      .select("id, title, category, period_label, winner_id, status")
      .eq("status", "revealed"),
  ]);

  const profiles = profilesRaw ?? [];
  const events = eventsRaw ?? [];
  const participants = participantsRaw ?? [];
  const media = mediaRaw ?? [];
  const interactions = interactionsRaw ?? [];
  const quotes = quotesRaw ?? [];
  const challenges = challengesRaw ?? [];
  const awards = awardsRaw ?? [];

  // Contagens por usuário
  const mediaCount = new Map<string, number>();
  for (const m of media) {
    if (m.user_id) {
      mediaCount.set(m.user_id, (mediaCount.get(m.user_id) ?? 0) + 1);
    }
  }
  const maxMedia = Math.max(1, ...Array.from(mediaCount.values()));

  const interactionCount = new Map<string, number>();
  for (const i of interactions) {
    if (i.user_id) {
      interactionCount.set(
        i.user_id,
        (interactionCount.get(i.user_id) ?? 0) + 1
      );
    }
  }
  for (const ec of eventCommentsRaw ?? []) {
    if (ec.user_id) {
      interactionCount.set(
        ec.user_id,
        (interactionCount.get(ec.user_id) ?? 0) + 1
      );
    }
  }

  const quoteCount = new Map<string, number>();
  for (const q of quotes) {
    if (q.submitted_by) {
      quoteCount.set(
        q.submitted_by,
        (quoteCount.get(q.submitted_by) ?? 0) + 1
      );
    }
  }

  const challengeCompletedCount = new Map<string, number>();
  const challengeFailedCount = new Map<string, number>();
  const challengePointsMap = new Map<string, number>();
  for (const c of challenges) {
    if (!c.user_id) continue;
    if (c.status === "completed") {
      challengeCompletedCount.set(
        c.user_id,
        (challengeCompletedCount.get(c.user_id) ?? 0) + 1
      );
      const pts =
        typeof c.points === "number"
          ? c.points
          : c.difficulty === "easy"
            ? 10
            : c.difficulty === "hard"
              ? 50
              : 25;
      challengePointsMap.set(
        c.user_id,
        (challengePointsMap.get(c.user_id) ?? 0) + pts
      );
    } else if (c.status === "failed") {
      challengeFailedCount.set(
        c.user_id,
        (challengeFailedCount.get(c.user_id) ?? 0) + 1
      );
    }
  }

  // Raw resenha score para normalizar entre membros (inclui bônus de pontos de desafio)
  const rawResenha = new Map<string, number>();
  for (const p of profiles) {
    const uid = p.id as string;
    const score =
      (interactionCount.get(uid) ?? 0) * 1 +
      (quoteCount.get(uid) ?? 0) * 3 +
      Math.round((challengePointsMap.get(uid) ?? 0) * 0.25);
    rawResenha.set(uid, score);
  }
  const maxResenha = Math.max(1, ...Array.from(rawResenha.values()));

  const results: PlayerCardStats[] = profiles.map((p) => {
    const uid = p.id as string;
    const createdDate = String(p.created_at).slice(0, 10);

    const eligibleEvents = events.filter((ev) => ev.event_date >= createdDate);
    const eligibleCount = eligibleEvents.length;

    const userParticipations = participants.filter((pt) => pt.user_id === uid);
    const attended = userParticipations.filter(
      (pt) => pt.status === "attended"
    ).length;
    const flaked = userParticipations.filter(
      (pt) => pt.status === "flaked"
    ).length;

    // 1. Presença (0..99)
    const presenca =
      eligibleCount > 0 ? clampAttr((attended / eligibleCount) * 99) : 50;

    // 2. Paparazzi (0..99)
    const userMedia = mediaCount.get(uid) ?? 0;
    const paparazzi =
      userMedia > 0
        ? clampAttr(25 + (userMedia / maxMedia) * 74)
        : 15;

    // 3. Resenha (0..99)
    const rScore = rawResenha.get(uid) ?? 0;
    const resenha =
      rScore > 0 ? clampAttr(25 + (rScore / maxResenha) * 74) : 20;

    // 4. Comprometimento (inverso da taxa de flaked)
    const totalMarks = attended + flaked;
    const comprometimento =
      totalMarks > 0
        ? clampAttr((1 - flaked / totalMarks) * 99)
        : 80;

    // Overall (média ponderada)
    const overall = clampAttr(
      presenca * 0.3 +
        comprometimento * 0.25 +
        resenha * 0.25 +
        paparazzi * 0.2
    );

    const userAwards: PlayerAward[] = awards
      .filter((a) => a.winner_id === uid)
      .map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        period_label: a.period_label,
      }));

    return {
      userId: uid,
      name: (p.name || "Membro") as string,
      nickname: (p.nickname || p.name || "Membro") as string,
      avatarUrl: (p.avatar_url as string | null) ?? null,
      overall,
      attributes: {
        presenca,
        paparazzi,
        resenha,
        comprometimento,
      },
      challengesCompleted: challengeCompletedCount.get(uid) ?? 0,
      challengesFailed: challengeFailedCount.get(uid) ?? 0,
      challengePoints: challengePointsMap.get(uid) ?? 0,
      awards: userAwards,
    };
  });

  return results.sort((a, b) => b.overall - a.overall);
}
