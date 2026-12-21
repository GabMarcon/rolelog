export type EventType = "role" | "trip";
export type ParticipantStatus = "confirmed" | "attended" | "flaked";
export type ReactionKey = "fire" | "heart" | "laugh" | "skull" | "trophy";

export const VIBE_TAGS = [
  "Clássico",
  "Resenha",
  "Caos",
  "Churrasco",
  "Praia",
  "Bar",
  "Ano Novo",
] as const;

export const REACTION_KEYS: ReactionKey[] = [
  "fire",
  "heart",
  "laugh",
  "skull",
  "trophy",
];

export type ProfileSummary = {
  id: string;
  name: string;
  nickname: string;
  avatar_url: string | null;
};

export type EventParticipantItem = {
  id: string;
  event_id: string;
  user_id: string | null;
  guest_name: string | null;
  status: ParticipantStatus;
  profile: ProfileSummary | null;
};

export type MediaInteractionItem = {
  id: string;
  media_id: string;
  user_id: string;
  type: "comment" | "reaction";
  content: string;
  created_at: string;
  profile: ProfileSummary | null;
};

export type MediaItem = {
  id: string;
  event_id: string;
  user_id: string;
  url: string;
  type: "image" | "video";
  caption: string | null;
  created_at: string;
  profile: ProfileSummary | null;
  interactions: MediaInteractionItem[];
};

export type EventCardData = {
  id: string;
  event_type: EventType;
  title: string;
  description: string | null;
  event_date: string;
  end_date: string | null;
  location_name: string | null;
  vibe_tags: string[];
  soundtrack_url: string | null;
  reveal_at: string | null;
  created_by: string;
  created_at: string;
  participants: EventParticipantItem[];
  media: Array<{
    id: string;
    url: string;
    type: "image" | "video";
  }>;
};

export function getInitials(label: string): string {
  return label
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatShortDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  })
    .format(date)
    .replace(/\.$/, "");
}

export function formatTripRange(
  startDate: string,
  endDate: string | null
): string {
  const start = formatShortDate(startDate);
  if (!endDate || endDate === startDate) return start;
  return `${start} – ${formatShortDate(endDate)}`;
}

export function formatDayHeading(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "America/Sao_Paulo",
  })
    .format(date)
    .replace(/\.$/, "");
}

export function getDayKey(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
  return parts;
}

export function formatRevealTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  })
    .format(date)
    .replace(/\.$/, "");
}
