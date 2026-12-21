"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { EventType, ParticipantStatus, ReactionKey } from "@/lib/events";

export type CreateEventPayload = {
  event_type: EventType;
  title: string;
  description: string;
  event_date: string;
  end_date: string | null;
  location_name: string;
  vibe_tags: string[];
  soundtrack_url: string;
  disposable_camera: boolean;
  participant_ids: string[];
  guest_names: string[];
};

function computeNextDayNoonBrt(baseDateStr: string): string {
  const [year, month, day] = baseDateStr.split("-").map(Number);
  if (year && month && day) {
    // Dia seguinte às 12:00 UTC-3 = 15:00 UTC
    const nextDay = new Date(Date.UTC(year, month - 1, day + 1, 15, 0, 0));
    return nextDay.toISOString();
  }
  const now = new Date();
  const tomorrow = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1,
      15,
      0,
      0
    )
  );
  return tomorrow.toISOString();
}

export async function createEventAction(
  payload: CreateEventPayload
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const title = payload.title.trim();
  if (!title) {
    return { error: "Informe um título para o rolê ou viagem." };
  }

  if (!payload.event_date) {
    return { error: "Selecione a data." };
  }

  if (
    payload.event_type === "trip" &&
    payload.end_date &&
    payload.end_date < payload.event_date
  ) {
    return { error: "A data de volta não pode ser anterior à data de ida." };
  }

  const revealAt = payload.disposable_camera
    ? computeNextDayNoonBrt(
        payload.event_type === "trip" && payload.end_date
          ? payload.end_date
          : payload.event_date
      )
    : null;

  const { data: event, error: eventError } = await supabase
    .from("events")
    .insert({
      event_type: payload.event_type,
      title,
      description: payload.description.trim() || null,
      event_date: payload.event_date,
      end_date:
        payload.event_type === "trip" ? payload.end_date || null : null,
      location_name: payload.location_name.trim() || null,
      vibe_tags: payload.vibe_tags,
      soundtrack_url: payload.soundtrack_url.trim() || null,
      reveal_at: revealAt,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (eventError || !event) {
    return { error: "Não foi possível criar o registro. Tente novamente." };
  }

  const uniqueMemberIds = Array.from(new Set(payload.participant_ids));
  const uniqueGuests = Array.from(
    new Set(payload.guest_names.map((g) => g.trim()).filter(Boolean))
  );

  const participantRows: Array<{
    event_id: string;
    user_id: string | null;
    guest_name: string | null;
    status: ParticipantStatus;
  }> = [
    ...uniqueMemberIds.map((uid) => ({
      event_id: event.id,
      user_id: uid,
      guest_name: null,
      status: "attended" as const,
    })),
    ...uniqueGuests.map((guest) => ({
      event_id: event.id,
      user_id: null,
      guest_name: guest,
      status: "attended" as const,
    })),
  ];

  if (participantRows.length > 0) {
    await supabase.from("event_participants").insert(participantRows);
  }

  revalidatePath("/");
  redirect(`/events/${event.id}`);
}

export async function toggleParticipantStatusAction(
  participantId: string,
  eventId: string,
  currentStatus: ParticipantStatus
): Promise<{ status?: ParticipantStatus; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const nextStatus: ParticipantStatus =
    currentStatus === "flaked" ? "attended" : "flaked";

  const { error } = await supabase
    .from("event_participants")
    .update({ status: nextStatus })
    .eq("id", participantId);

  if (error) {
    return { error: "Erro ao atualizar presença." };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/");
  return { status: nextStatus };
}

export async function saveEventMediaAction(
  eventId: string,
  items: Array<{ url: string; type: "image" | "video"; caption?: string }>
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  if (items.length === 0) return {};

  const { error } = await supabase.from("media").insert(
    items.map((item) => ({
      event_id: eventId,
      user_id: user.id,
      url: item.url,
      type: item.type,
      caption: item.caption?.trim() || null,
    }))
  );

  if (error) {
    return { error: "Erro ao salvar mídias no banco." };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/");
  return {};
}

export async function toggleReactionAction(
  mediaId: string,
  eventId: string,
  reactionKey: ReactionKey
): Promise<{ added?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: existing } = await supabase
    .from("interactions")
    .select("id")
    .eq("media_id", mediaId)
    .eq("user_id", user.id)
    .eq("type", "reaction")
    .eq("content", reactionKey)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("interactions")
      .delete()
      .eq("id", existing.id);

    if (error) return { error: "Erro ao remover reação." };
    revalidatePath(`/events/${eventId}`);
    return { added: false };
  }

  const { error } = await supabase.from("interactions").insert({
    media_id: mediaId,
    user_id: user.id,
    type: "reaction",
    content: reactionKey,
  });

  if (error) return { error: "Erro ao reagir." };
  revalidatePath(`/events/${eventId}`);
  return { added: true };
}

export async function addCommentAction(
  mediaId: string,
  eventId: string,
  content: string
): Promise<{
  comment?: {
    id: string;
    content: string;
    created_at: string;
    user_id: string;
  };
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const trimmed = content.trim();
  if (!trimmed) {
    return { error: "Escreva um comentário." };
  }

  const { data, error } = await supabase
    .from("interactions")
    .insert({
      media_id: mediaId,
      user_id: user.id,
      type: "comment",
      content: trimmed,
    })
    .select("id, content, created_at, user_id")
    .single();

  if (error || !data) {
    return { error: "Erro ao enviar comentário." };
  }

  revalidatePath(`/events/${eventId}`);
  return { comment: data };
}
