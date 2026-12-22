"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendPushToGroup } from "@/lib/push";

export type ChallengeDifficulty = "easy" | "medium" | "hard";
export type EventChallengeStatus = "active" | "completed" | "failed";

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

  const [{ data: allChallenges, error: chErr }, { data: alreadyDrawn }] =
    await Promise.all([
      supabase.from("challenges").select("id, title, difficulty"),
      supabase
        .from("event_challenges")
        .select("challenge_id")
        .eq("event_id", eventId)
        .eq("user_id", user.id),
    ]);

  if (chErr) {
    console.error("[drawChallengeAction] erro ao buscar desafios:", chErr);
    return { error: `Erro ao buscar desafios: ${chErr.message}` };
  }

  const drawnIds = new Set(
    (alreadyDrawn ?? [])
      .map((row) => row.challenge_id as string | null)
      .filter((id): id is string => Boolean(id))
  );

  const available = (allChallenges ?? []).filter((c) => !drawnIds.has(c.id));

  if (available.length === 0) {
    return {
      error:
        "Você já sorteou todos os desafios disponíveis neste rolê. Sugira um novo!",
    };
  }

  const picked = available[Math.floor(Math.random() * available.length)];

  const { error: insertErr } = await supabase.from("event_challenges").insert({
    event_id: eventId,
    user_id: user.id,
    challenge_id: picked.id,
    title: picked.title,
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

export async function updateEventChallengeStatusAction(
  eventChallengeId: string,
  eventId: string,
  status: "completed" | "failed"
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
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", eventChallengeId)
    .eq("user_id", user.id);

  if (error) {
    console.error("[updateEventChallengeStatusAction] erro:", error);
    return { error: `Erro ao atualizar desafio: ${error.message}` };
  }

  if (status === "completed") {
    void sendPushToGroup(user.id, {
      title: "Desafio cumprido no rolê",
      body: "Alguém acabou de completar um desafio!",
      url: `/events/${eventId}`,
    });
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/profile");
  return {};
}

export async function suggestChallengeAction(payload: {
  title: string;
  difficulty: ChallengeDifficulty;
  eventId: string;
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
  });

  if (error) {
    console.error("[suggestChallengeAction] erro:", error);
    return { error: `Erro ao cadastrar desafio: ${error.message}` };
  }

  revalidatePath(`/events/${payload.eventId}`);
  return {};
}
