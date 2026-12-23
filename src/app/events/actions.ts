"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { deleteR2Keys, extractR2KeyFromUrl } from "@/lib/r2";
import { sendPushToGroup } from "@/lib/push";
import type { EventType, ParticipantStatus } from "@/lib/events";

export type CreateEventPayload = {
  event_type: EventType;
  title: string;
  description: string;
  event_date: string;
  end_date: string | null;
  location_name: string;
  lat: number | null;
  lng: number | null;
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
  const eventDate = payload.event_date.trim();
  const sanitizedEndDate =
    payload.event_type === "trip"
      ? payload.end_date?.trim() || null
      : null;

  if (!title) {
    return { error: "Informe um título para o rolê ou viagem." };
  }

  if (!eventDate) {
    return { error: "Selecione a data." };
  }

  if (sanitizedEndDate && sanitizedEndDate < eventDate) {
    return { error: "A data de volta não pode ser anterior à data de ida." };
  }

  // Garante que o perfil do usuário exista antes de referenciar created_by
  const fallbackName =
    (user.user_metadata?.name as string | undefined)?.trim() ||
    user.email?.split("@")[0] ||
    "Membro";
  const fallbackNickname =
    (user.user_metadata?.nickname as string | undefined)?.trim() ||
    fallbackName;

  const { error: ensureProfileError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        name: fallbackName,
        nickname: fallbackNickname,
      },
      { onConflict: "id", ignoreDuplicates: true }
    );

  if (ensureProfileError) {
    console.error(
      "[createEventAction] erro ao garantir profile:",
      ensureProfileError
    );
  }

  const revealAt = payload.disposable_camera
    ? computeNextDayNoonBrt(sanitizedEndDate ?? eventDate)
    : null;

  const { data: event, error: eventError } = await supabase
    .from("events")
    .insert({
      event_type: payload.event_type,
      title,
      description: payload.description?.trim() || null,
      event_date: eventDate,
      end_date: sanitizedEndDate,
      location_name: payload.location_name?.trim() || null,
      lat: typeof payload.lat === "number" && Number.isFinite(payload.lat) ? payload.lat : null,
      lng: typeof payload.lng === "number" && Number.isFinite(payload.lng) ? payload.lng : null,
      vibe_tags: Array.isArray(payload.vibe_tags) ? payload.vibe_tags : [],
      soundtrack_url: payload.soundtrack_url?.trim() || null,
      reveal_at: revealAt,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (eventError || !event) {
    console.error("[createEventAction] erro ao inserir evento:", eventError);
    return {
      error: `Erro ao criar registro: ${eventError?.message ?? "tente novamente."}`,
    };
  }

  const uniqueMemberIds = Array.from(
    new Set(payload.participant_ids.map((id) => id.trim()).filter(Boolean))
  );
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
    const { error: participantsError } = await supabase
      .from("event_participants")
      .insert(participantRows);

    if (participantsError) {
      console.error(
        "[createEventAction] erro ao inserir participantes:",
        participantsError
      );
      return {
        error: `Evento criado, mas houve erro ao salvar participantes: ${participantsError.message}`,
      };
    }
  }

  void sendPushToGroup(user.id, {
    title:
      payload.event_type === "trip"
        ? "Nova viagem no Role"
        : "Novo rolê no Role",
    body: `${fallbackNickname} criou: ${title}`,
    url: `/events/${event.id}`,
  });

  revalidatePath("/");
  revalidatePath("/map");
  revalidatePath("/wrapped");
  redirect(`/events/${event.id}`);
}

export async function updateEventAction(
  eventId: string,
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
  const eventDate = payload.event_date.trim();
  const sanitizedEndDate =
    payload.event_type === "trip"
      ? payload.end_date?.trim() || null
      : null;

  if (!title) {
    return { error: "Informe um título para o rolê ou viagem." };
  }

  if (!eventDate) {
    return { error: "Selecione a data." };
  }

  if (sanitizedEndDate && sanitizedEndDate < eventDate) {
    return { error: "A data de volta não pode ser anterior à data de ida." };
  }

  const revealAt = payload.disposable_camera
    ? computeNextDayNoonBrt(sanitizedEndDate ?? eventDate)
    : null;

  const { error: updateError } = await supabase
    .from("events")
    .update({
      event_type: payload.event_type,
      title,
      description: payload.description?.trim() || null,
      event_date: eventDate,
      end_date: sanitizedEndDate,
      location_name: payload.location_name?.trim() || null,
      lat: typeof payload.lat === "number" && Number.isFinite(payload.lat) ? payload.lat : null,
      lng: typeof payload.lng === "number" && Number.isFinite(payload.lng) ? payload.lng : null,
      vibe_tags: Array.isArray(payload.vibe_tags) ? payload.vibe_tags : [],
      soundtrack_url: payload.soundtrack_url?.trim() || null,
      reveal_at: revealAt,
    })
    .eq("id", eventId);

  if (updateError) {
    console.error("[updateEventAction] erro ao atualizar evento:", updateError);
    return { error: `Erro ao atualizar registro: ${updateError.message}` };
  }

  // Sincroniza participantes preservando status de quem já estava
  const { data: existingParticipants } = await supabase
    .from("event_participants")
    .select("id, user_id, guest_name")
    .eq("event_id", eventId);

  const existing = existingParticipants ?? [];
  const nextMemberSet = new Set(
    payload.participant_ids.map((id) => id.trim()).filter(Boolean)
  );
  const nextGuestSet = new Set(
    payload.guest_names.map((g) => g.trim()).filter(Boolean)
  );

  const toDeleteIds = existing
    .filter((p) => {
      if (p.user_id) return !nextMemberSet.has(p.user_id);
      if (p.guest_name) return !nextGuestSet.has(p.guest_name);
      return true;
    })
    .map((p) => p.id);

  if (toDeleteIds.length > 0) {
    const { error: delErr } = await supabase
      .from("event_participants")
      .delete()
      .in("id", toDeleteIds);
    if (delErr) {
      console.error("[updateEventAction] erro ao remover participantes:", delErr);
    }
  }

  const existingMemberIds = new Set(
    existing.map((p) => p.user_id).filter(Boolean)
  );
  const existingGuestNames = new Set(
    existing.map((p) => p.guest_name).filter(Boolean)
  );

  const toInsert = [
    ...Array.from(nextMemberSet)
      .filter((uid) => !existingMemberIds.has(uid))
      .map((uid) => ({
        event_id: eventId,
        user_id: uid,
        guest_name: null,
        status: "attended" as const,
      })),
    ...Array.from(nextGuestSet)
      .filter((guest) => !existingGuestNames.has(guest))
      .map((guest) => ({
        event_id: eventId,
        user_id: null,
        guest_name: guest,
        status: "attended" as const,
      })),
  ];

  if (toInsert.length > 0) {
    const { error: insErr } = await supabase
      .from("event_participants")
      .insert(toInsert);
    if (insErr) {
      console.error("[updateEventAction] erro ao inserir participantes:", insErr);
      return { error: `Erro ao atualizar participantes: ${insErr.message}` };
    }
  }

  revalidatePath("/");
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/map");
  revalidatePath("/wrapped");
  redirect(`/events/${eventId}`);
}

export async function deleteEventAction(
  eventId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: event } = await supabase
    .from("events")
    .select("created_by")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) {
    return { error: "Registro não encontrado." };
  }

  if (event.created_by !== user.id) {
    return { error: "Apenas quem criou este registro pode excluí-lo." };
  }

  const { data: eventMedia } = await supabase
    .from("media")
    .select("url")
    .eq("event_id", eventId);

  const r2Keys = (eventMedia ?? [])
    .map((m) => extractR2KeyFromUrl(m.url as string | null))
    .filter((k): k is string => Boolean(k));

  const { error } = await supabase.from("events").delete().eq("id", eventId);

  if (error) {
    console.error("[deleteEventAction] erro ao excluir evento:", error);
    return { error: `Erro ao excluir registro: ${error.message}` };
  }

  await deleteR2Keys(r2Keys);

  revalidatePath("/");
  revalidatePath("/quotes");
  revalidatePath("/wrapped");
  return { success: true };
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
    console.error("[toggleParticipantStatusAction] erro:", error);
    return { error: `Erro ao atualizar presença: ${error.message}` };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/");
  revalidatePath("/wrapped");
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
    console.error("[saveEventMediaAction] erro:", error);
    return { error: `Erro ao salvar mídias: ${error.message}` };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/");
  revalidatePath("/wrapped");
  return {};
}

export async function toggleReactionAction(
  mediaId: string,
  eventId: string,
  reactionKey: string
): Promise<{ added?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: existingList, error: fetchError } = await supabase
    .from("interactions")
    .select("id, content")
    .eq("media_id", mediaId)
    .eq("user_id", user.id)
    .eq("type", "reaction");

  if (fetchError) {
    console.error("[toggleReactionAction] erro ao consultar reação:", fetchError);
    return { error: `Erro ao reagir: ${fetchError.message}` };
  }

  const rows = existingList ?? [];
  const clickedSame = rows.some((r) => r.content === reactionKey);

  // Remove qualquer reação anterior do usuário nesta mídia (garante máx. 1 reação por item)
  if (rows.length > 0) {
    const { error: delErr } = await supabase
      .from("interactions")
      .delete()
      .eq("media_id", mediaId)
      .eq("user_id", user.id)
      .eq("type", "reaction");

    if (delErr) {
      console.error("[toggleReactionAction] erro ao remover reação:", delErr);
      return { error: `Erro ao atualizar reação: ${delErr.message}` };
    }
  }

  if (clickedSame) {
    revalidatePath(`/events/${eventId}`);
    revalidatePath("/wrapped");
    return { added: false };
  }

  const { error } = await supabase.from("interactions").insert({
    media_id: mediaId,
    user_id: user.id,
    type: "reaction",
    content: reactionKey,
  });

  if (error) {
    console.error("[toggleReactionAction] erro ao inserir reação:", error);
    return { error: `Erro ao reagir: ${error.message}` };
  }
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/wrapped");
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
    console.error("[addCommentAction] erro:", error);
    return {
      error: `Erro ao enviar comentário: ${error?.message ?? "tente novamente."}`,
    };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/wrapped");
  return { comment: data };
}
