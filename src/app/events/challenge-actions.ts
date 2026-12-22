"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendPushToGroup } from "@/lib/push";

export type ChallengeDifficulty = "easy" | "medium" | "hard";
export type EventChallengeStatus = "active" | "completed" | "failed";

function pointsForDifficulty(difficulty: ChallengeDifficulty): number {
  if (difficulty === "easy") return 10;
  if (difficulty === "hard") return 50;
  return 25;
}

export async function drawChallengeAction(eventId: string): Promise<{
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const [
    { data: allChallenges, error: chErr },
    { data: userCompleted },
    { data: activeInEvent },
  ] = await Promise.all([
    supabase
      .from("challenges")
      .select("id, title, difficulty")
      .eq("archived", false),
    supabase
      .from("event_challenges")
      .select("challenge_id")
      .eq("user_id", user.id)
      .eq("status", "completed"),
    supabase
      .from("event_challenges")
      .select("challenge_id")
      .eq("event_id", eventId)
      .eq("user_id", user.id)
      .eq("status", "active"),
  ]);

  if (chErr) {
    console.error("[drawChallengeAction] erro ao buscar desafios:", chErr);
    return { error: `Erro ao buscar desafios: ${chErr.message}` };
  }

  const blockedIds = new Set<string>();
  for (const row of userCompleted ?? []) {
    if (row.challenge_id) blockedIds.add(row.challenge_id as string);
  }
  for (const row of activeInEvent ?? []) {
    if (row.challenge_id) blockedIds.add(row.challenge_id as string);
  }

  const available = (allChallenges ?? []).filter((c) => !blockedIds.has(c.id));

  if (available.length === 0) {
    return {
      error:
        "Não há novos desafios disponíveis para sortear (você já cumpriu todos ou eles estão ativos). Sugira um novo!",
    };
  }

  const picked = available[Math.floor(Math.random() * available.length)];
  const difficulty = (picked.difficulty as ChallengeDifficulty) ?? "medium";
  const points = pointsForDifficulty(difficulty);

  const { error: insertErr } = await supabase.from("event_challenges").insert({
    event_id: eventId,
    user_id: user.id,
    challenge_id: picked.id,
    title: picked.title,
    difficulty,
    points,
    status: "active",
  });

  if (insertErr) {
    console.error("[drawChallengeAction] erro ao sortear:", insertErr);
    return { error: `Erro ao sortear desafio: ${insertErr.message}` };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/profile");
  return {};
}

export async function pickChallengeAction(
  eventId: string,
  challengeId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const [{ data: challenge }, { data: completed }, { data: activeHere }] =
    await Promise.all([
      supabase
        .from("challenges")
        .select("id, title, difficulty, archived")
        .eq("id", challengeId)
        .maybeSingle(),
      supabase
        .from("event_challenges")
        .select("id")
        .eq("user_id", user.id)
        .eq("challenge_id", challengeId)
        .eq("status", "completed")
        .limit(1),
      supabase
        .from("event_challenges")
        .select("id")
        .eq("event_id", eventId)
        .eq("user_id", user.id)
        .eq("challenge_id", challengeId)
        .eq("status", "active")
        .limit(1),
    ]);

  if (!challenge || challenge.archived) {
    return { error: "Desafio indisponível." };
  }

  if ((completed ?? []).length > 0) {
    return { error: "Você já concluiu este desafio anteriormente." };
  }

  if ((activeHere ?? []).length > 0) {
    return { error: "Este desafio já está ativo para você neste rolê." };
  }

  const difficulty = (challenge.difficulty as ChallengeDifficulty) ?? "medium";
  const points = pointsForDifficulty(difficulty);

  const { error: insertErr } = await supabase.from("event_challenges").insert({
    event_id: eventId,
    user_id: user.id,
    challenge_id: challenge.id,
    title: challenge.title,
    difficulty,
    points,
    status: "active",
  });

  if (insertErr) {
    console.error("[pickChallengeAction] erro:", insertErr);
    return { error: `Erro ao escolher desafio: ${insertErr.message}` };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/profile");
  return {};
}

export async function completeChallengeWithProofAction(payload: {
  eventChallengeId: string;
  eventId: string;
  challengeTitle: string;
  proof?: { url: string; type: "image" | "video" } | null;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  let proofMediaId: string | null = null;

  if (payload.proof?.url) {
    const { data: mediaRow, error: mediaErr } = await supabase
      .from("media")
      .insert({
        event_id: payload.eventId,
        user_id: user.id,
        url: payload.proof.url,
        type: payload.proof.type,
        caption: `Prova do desafio: ${payload.challengeTitle}`,
      })
      .select("id")
      .single();

    if (mediaErr) {
      console.error("[completeChallengeWithProofAction] erro na mídia:", mediaErr);
      return { error: `Erro ao salvar prova: ${mediaErr.message}` };
    }
    proofMediaId = mediaRow.id as string;
  }

  const { error } = await supabase
    .from("event_challenges")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
      ...(proofMediaId ? { proof_media_id: proofMediaId } : {}),
    })
    .eq("id", payload.eventChallengeId)
    .eq("user_id", user.id);

  if (error) {
    console.error("[completeChallengeWithProofAction] erro:", error);
    return { error: `Erro ao concluir desafio: ${error.message}` };
  }

  void sendPushToGroup(user.id, {
    title: "Desafio cumprido no rolê",
    body: payload.challengeTitle,
    url: `/events/${payload.eventId}`,
  });

  revalidatePath(`/events/${payload.eventId}`);
  revalidatePath("/profile");
  return {};
}

export async function failChallengeAction(
  eventChallengeId: string,
  eventId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { error } = await supabase
    .from("event_challenges")
    .update({
      status: "failed",
      completed_at: null,
    })
    .eq("id", eventChallengeId)
    .eq("user_id", user.id);

  if (error) {
    console.error("[failChallengeAction] erro:", error);
    return { error: `Erro ao atualizar desafio: ${error.message}` };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/profile");
  return {};
}

export async function suggestChallengeAction(payload: {
  title: string;
  difficulty: ChallengeDifficulty;
  eventId?: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const title = payload.title.trim();
  if (!title) {
    return { error: "Escreva o texto do desafio." };
  }

  const { error } = await supabase.from("challenges").insert({
    title,
    difficulty: payload.difficulty,
    created_by: user.id,
    archived: false,
  });

  if (error) {
    console.error("[suggestChallengeAction] erro:", error);
    return { error: `Erro ao cadastrar desafio: ${error.message}` };
  }

  if (payload.eventId) revalidatePath(`/events/${payload.eventId}`);
  return {};
}

export async function updateChallengeAction(payload: {
  challengeId: string;
  title: string;
  difficulty: ChallengeDifficulty;
  eventId?: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const title = payload.title.trim();
  if (!title) {
    return { error: "Escreva o texto do desafio." };
  }

  const { data: existing } = await supabase
    .from("challenges")
    .select("created_by")
    .eq("id", payload.challengeId)
    .maybeSingle();

  if (!existing || existing.created_by !== user.id) {
    return { error: "Apenas quem sugeriu este desafio pode editá-lo." };
  }

  const { error } = await supabase
    .from("challenges")
    .update({ title, difficulty: payload.difficulty })
    .eq("id", payload.challengeId);

  if (error) {
    console.error("[updateChallengeAction] erro:", error);
    return { error: `Erro ao atualizar desafio: ${error.message}` };
  }

  if (payload.eventId) revalidatePath(`/events/${payload.eventId}`);
  return {};
}

export async function deleteOrArchiveChallengeAction(payload: {
  challengeId: string;
  eventId?: string;
}): Promise<{ archived?: boolean; deleted?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: existing } = await supabase
    .from("challenges")
    .select("created_by")
    .eq("id", payload.challengeId)
    .maybeSingle();

  if (!existing || existing.created_by !== user.id) {
    return { error: "Apenas quem sugeriu este desafio pode excluí-lo." };
  }

  const { count } = await supabase
    .from("event_challenges")
    .select("id", { count: "exact", head: true })
    .eq("challenge_id", payload.challengeId)
    .eq("status", "completed");

  if ((count ?? 0) > 0) {
    const { error } = await supabase
      .from("challenges")
      .update({ archived: true })
      .eq("id", payload.challengeId);

    if (error) {
      return { error: `Erro ao arquivar desafio: ${error.message}` };
    }

    if (payload.eventId) revalidatePath(`/events/${payload.eventId}`);
    return { archived: true };
  }

  const { error } = await supabase
    .from("challenges")
    .delete()
    .eq("id", payload.challengeId);

  if (error) {
    return { error: `Erro ao excluir desafio: ${error.message}` };
  }

  if (payload.eventId) revalidatePath(`/events/${payload.eventId}`);
  return { deleted: true };
}
