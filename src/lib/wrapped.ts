import { createClient } from "@/lib/supabase/server";

export type WrappedPeriodType =
  | "monthly"
  | "quarterly"
  | "semiannual"
  | "annual";

export type WrappedStats = {
  periodType: WrappedPeriodType;
  periodLabel: string;
  startDate: string;
  endDate: string;
  summary: {
    totalRoles: number;
    totalTrips: number;
    totalTripDays: number;
    totalPhotos: number;
    totalVideos: number;
    totalQuotes: number;
  };
  tripsHighlight: {
    destinations: string[];
    tripMediaCount: number;
    topTrip: {
      id: string;
      title: string;
      location: string | null;
      mediaCount: number;
    } | null;
  } | null;
  baladeiro: {
    name: string;
    attendedCount: number;
  } | null;
  furao: {
    name: string;
    flakedCount: number;
    attendanceRate: number;
  } | null;
  panelinha: {
    memberA: string;
    memberB: string;
    togetherCount: number;
    compatibility: number;
  } | null;
  clandestine: Array<{
    sentence: string;
    count: number;
  }>;
  paparazzi: {
    name: string;
    mediaCount: number;
  } | null;
  vipGuest: {
    name: string;
    appearances: number;
  } | null;
  photoOfPeriod: {
    id: string;
    url: string;
    type: "image" | "video";
    eventTitle: string;
    uploaderName: string;
    interactionCount: number;
  } | null;
  annualExtras: {
    topQuotes: Array<{
      id: string;
      content: string;
      authorName: string;
    }>;
    monthlyTimeline: Array<{
      month: number;
      label: string;
      roles: number;
      trips: number;
    }>;
  } | null;
};

const MONTH_SHORT_PT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function toIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getPeriodRange(
  periodType: WrappedPeriodType,
  referenceDate: Date
): { startDate: string; endDate: string; label: string } {
  const year = referenceDate.getUTCFullYear();
  const month = referenceDate.getUTCMonth(); // 0..11

  if (periodType === "monthly") {
    const start = new Date(Date.UTC(year, month, 1));
    const end = new Date(Date.UTC(year, month + 1, 0));
    const monthName = new Intl.DateTimeFormat("pt-BR", {
      month: "long",
      timeZone: "UTC",
    }).format(start);
    const label = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} de ${year}`;
    return { startDate: toIsoDate(start), endDate: toIsoDate(end), label };
  }

  if (periodType === "quarterly") {
    const quarter = Math.floor(month / 3); // 0..3
    const start = new Date(Date.UTC(year, quarter * 3, 1));
    const end = new Date(Date.UTC(year, quarter * 3 + 3, 0));
    return {
      startDate: toIsoDate(start),
      endDate: toIsoDate(end),
      label: `${quarter + 1}º Trimestre de ${year}`,
    };
  }

  if (periodType === "semiannual") {
    const half = month < 6 ? 0 : 1;
    const start = new Date(Date.UTC(year, half * 6, 1));
    const end = new Date(Date.UTC(year, half * 6 + 6, 0));
    return {
      startDate: toIsoDate(start),
      endDate: toIsoDate(end),
      label: `${half + 1}º Semestre de ${year}`,
    };
  }

  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31));
  return {
    startDate: toIsoDate(start),
    endDate: toIsoDate(end),
    label: `Ano de ${year}`,
  };
}

function diffDaysInclusive(startStr: string, endStr: string | null): number {
  if (!endStr) return 1;
  const s = new Date(`${startStr}T00:00:00Z`).getTime();
  const e = new Date(`${endStr}T00:00:00Z`).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
}

export async function getWrappedStats(
  periodType: WrappedPeriodType,
  referenceDate: Date
): Promise<WrappedStats> {
  const { startDate, endDate, label } = getPeriodRange(
    periodType,
    referenceDate
  );

  const supabase = await createClient();

  const startTs = `${startDate}T00:00:00.000Z`;
  const endTs = `${endDate}T23:59:59.999Z`;

  const [{ data: profilesRaw }, { data: eventsRaw }, { data: quotesRaw }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, name, nickname, created_at"),
      supabase
        .from("events")
        .select(
          `
          id,
          event_type,
          title,
          event_date,
          end_date,
          location_name,
          event_participants (
            user_id,
            guest_name,
            status
          ),
          media (
            id,
            user_id,
            url,
            type,
            interactions (
              id
            )
          )
        `
        )
        .gte("event_date", startDate)
        .lte("event_date", endDate)
        .order("event_date", { ascending: true }),
      supabase
        .from("quotes")
        .select(
          `
          id,
          content,
          author_id,
          author_guest_name,
          created_at,
          author:author_id (
            nickname,
            name
          )
        `
        )
        .gte("created_at", startTs)
        .lte("created_at", endTs)
        .order("created_at", { ascending: false }),
    ]);

  const profiles = profilesRaw ?? [];
  const profileMap = new Map(
    profiles.map((p) => [
      p.id as string,
      {
        id: p.id as string,
        name: (p.nickname || p.name || "Membro") as string,
        createdAtDate: String(p.created_at).slice(0, 10),
      },
    ])
  );

  const events = eventsRaw ?? [];
  const quotes = quotesRaw ?? [];

  let totalRoles = 0;
  let totalTrips = 0;
  let totalTripDays = 0;
  let totalPhotos = 0;
  let totalVideos = 0;

  const tripDestinations = new Set<string>();
  let tripMediaCount = 0;
  let topTrip: {
    id: string;
    title: string;
    location: string | null;
    mediaCount: number;
  } | null = null;

  const attendedCount = new Map<string, number>();
  const flakedCount = new Map<string, number>();
  const eligibleEventsCount = new Map<string, number>();
  const mediaByUser = new Map<string, number>();
  const guestCounts = new Map<string, number>();
  const pairTogether = new Map<string, number>();
  const memberEventSets = new Map<string, Set<string>>();
  const clandestineCounts = new Map<string, { a: string; b: string; c: string; count: number }>();

  let photoOfPeriod: WrappedStats["photoOfPeriod"] = null;

  const monthlyTimeline = MONTH_SHORT_PT.map((mLabel, idx) => ({
    month: idx,
    label: mLabel,
    roles: 0,
    trips: 0,
  }));

  for (const ev of events) {
    const isTrip = ev.event_type === "trip";
    if (isTrip) {
      totalTrips += 1;
      totalTripDays += diffDaysInclusive(ev.event_date, ev.end_date);
      if (ev.location_name) tripDestinations.add(ev.location_name);
    } else {
      totalRoles += 1;
    }

    const monthIdx = Number(String(ev.event_date).slice(5, 7)) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      if (isTrip) monthlyTimeline[monthIdx].trips += 1;
      else monthlyTimeline[monthIdx].roles += 1;
    }

    const mediaList = Array.isArray(ev.media) ? ev.media : [];
    if (isTrip) {
      tripMediaCount += mediaList.length;
      if (!topTrip || mediaList.length > topTrip.mediaCount) {
        topTrip = {
          id: ev.id,
          title: ev.title,
          location: ev.location_name,
          mediaCount: mediaList.length,
        };
      }
    }

    for (const m of mediaList) {
      if (m.type === "video") totalVideos += 1;
      else totalPhotos += 1;

      if (m.user_id) {
        mediaByUser.set(m.user_id, (mediaByUser.get(m.user_id) ?? 0) + 1);
      }

      const interactionCount = Array.isArray(m.interactions)
        ? m.interactions.length
        : 0;
      if (!photoOfPeriod || interactionCount > photoOfPeriod.interactionCount) {
        photoOfPeriod = {
          id: m.id,
          url: m.url,
          type: m.type as "image" | "video",
          eventTitle: ev.title,
          uploaderName: profileMap.get(m.user_id)?.name ?? "Membro",
          interactionCount,
        };
      }
    }

    // Membros ativos na data deste evento
    const activeMembersAtEvent = profiles
      .filter((p) => String(p.created_at).slice(0, 10) <= ev.event_date)
      .map((p) => p.id as string);

    for (const uid of activeMembersAtEvent) {
      eligibleEventsCount.set(uid, (eligibleEventsCount.get(uid) ?? 0) + 1);
    }

    const participants = Array.isArray(ev.event_participants)
      ? ev.event_participants
      : [];

    const attendedHere: string[] = [];

    for (const p of participants) {
      if (p.user_id) {
        if (p.status === "attended") {
          attendedHere.push(p.user_id);
          attendedCount.set(
            p.user_id,
            (attendedCount.get(p.user_id) ?? 0) + 1
          );
          if (!memberEventSets.has(p.user_id)) {
            memberEventSets.set(p.user_id, new Set());
          }
          memberEventSets.get(p.user_id)!.add(ev.id);
        } else if (p.status === "flaked") {
          flakedCount.set(p.user_id, (flakedCount.get(p.user_id) ?? 0) + 1);
        }
      } else if (p.guest_name && p.status !== "flaked") {
        const gName = String(p.guest_name).trim();
        if (gName) {
          guestCounts.set(gName, (guestCounts.get(gName) ?? 0) + 1);
        }
      }
    }

    // Panelinha (pares que saíram juntos)
    const uniqueAttended = Array.from(new Set(attendedHere)).sort();
    for (let i = 0; i < uniqueAttended.length; i++) {
      for (let j = i + 1; j < uniqueAttended.length; j++) {
        const key = `${uniqueAttended[i]}|${uniqueAttended[j]}`;
        pairTogether.set(key, (pairTogether.get(key) ?? 0) + 1);
      }
    }

    // Rolês Clandestinos: 2+ membros saíram sem outro membro ativo naquela data
    if (uniqueAttended.length >= 2) {
      const attendedSet = new Set(uniqueAttended);
      const missingMembers = activeMembersAtEvent.filter(
        (uid) => !attendedSet.has(uid)
      );

      for (const missing of missingMembers) {
        const a = uniqueAttended[0];
        const b = uniqueAttended[1];
        const key = `${a}|${b}|${missing}`;
        const prev = clandestineCounts.get(key);
        if (prev) {
          prev.count += 1;
        } else {
          clandestineCounts.set(key, { a, b, c: missing, count: 1 });
        }
      }
    }
  }

  // O Baladeiro
  let baladeiro: WrappedStats["baladeiro"] = null;
  for (const [uid, count] of attendedCount.entries()) {
    if (!baladeiro || count > baladeiro.attendedCount) {
      baladeiro = {
        name: profileMap.get(uid)?.name ?? "Membro",
        attendedCount: count,
      };
    }
  }

  // O Furão (maior número de flaked ou menor taxa de presença entre ativos)
  let furao: WrappedStats["furao"] = null;
  for (const [uid, eligible] of eligibleEventsCount.entries()) {
    if (eligible === 0) continue;
    const flaked = flakedCount.get(uid) ?? 0;
    const attended = attendedCount.get(uid) ?? 0;
    const rate = Math.round((attended / eligible) * 100);

    if (
      !furao ||
      flaked > furao.flakedCount ||
      (flaked === furao.flakedCount && rate < furao.attendanceRate)
    ) {
      furao = {
        name: profileMap.get(uid)?.name ?? "Membro",
        flakedCount: flaked,
        attendanceRate: rate,
      };
    }
  }

  // A Panelinha
  let panelinha: WrappedStats["panelinha"] = null;
  for (const [key, together] of pairTogether.entries()) {
    const [uidA, uidB] = key.split("|");
    const setA = memberEventSets.get(uidA) ?? new Set();
    const setB = memberEventSets.get(uidB) ?? new Set();
    const union = new Set([...setA, ...setB]).size;
    const compatibility = union > 0 ? Math.round((together / union) * 100) : 0;

    if (!panelinha || together > panelinha.togetherCount) {
      panelinha = {
        memberA: profileMap.get(uidA)?.name ?? "Membro",
        memberB: profileMap.get(uidB)?.name ?? "Membro",
        togetherCount: together,
        compatibility,
      };
    }
  }

  // Rolês Clandestinos
  const clandestine = Array.from(clandestineCounts.values())
    .sort((x, y) => y.count - x.count)
    .slice(0, 3)
    .map((entry) => {
      const nameA = profileMap.get(entry.a)?.name ?? "Membro";
      const nameB = profileMap.get(entry.b)?.name ?? "Membro";
      const nameC = profileMap.get(entry.c)?.name ?? "Membro";
      const vezes = entry.count === 1 ? "1 vez" : `${entry.count} vezes`;
      return {
        sentence: `Em ${label}, ${nameA} e ${nameB} saíram sem ${nameC} ${vezes}.`,
        count: entry.count,
      };
    });

  // O Paparazzi
  let paparazzi: WrappedStats["paparazzi"] = null;
  for (const [uid, count] of mediaByUser.entries()) {
    if (!paparazzi || count > paparazzi.mediaCount) {
      paparazzi = {
        name: profileMap.get(uid)?.name ?? "Membro",
        mediaCount: count,
      };
    }
  }

  // Convidado VIP
  let vipGuest: WrappedStats["vipGuest"] = null;
  for (const [name, appearances] of guestCounts.entries()) {
    if (!vipGuest || appearances > vipGuest.appearances) {
      vipGuest = { name, appearances };
    }
  }

  const annualExtras: WrappedStats["annualExtras"] =
    periodType === "annual"
      ? {
          topQuotes: quotes.slice(0, 3).map((q) => {
            const authorProf = Array.isArray(q.author)
              ? q.author[0]
              : q.author;
            return {
              id: q.id,
              content: q.content,
              authorName:
                authorProf?.nickname ||
                authorProf?.name ||
                q.author_guest_name ||
                "Anônimo",
            };
          }),
          monthlyTimeline,
        }
      : null;

  return {
    periodType,
    periodLabel: label,
    startDate,
    endDate,
    summary: {
      totalRoles,
      totalTrips,
      totalTripDays,
      totalPhotos,
      totalVideos,
      totalQuotes: quotes.length,
    },
    tripsHighlight:
      totalTrips > 0
        ? {
            destinations: Array.from(tripDestinations),
            tripMediaCount,
            topTrip,
          }
        : null,
    baladeiro,
    furao,
    panelinha,
    clandestine,
    paparazzi,
    vipGuest,
    photoOfPeriod,
    annualExtras,
  };
}
