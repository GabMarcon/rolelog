"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createAwardAction(payload: {
  title: string;
  category: string;
  periodLabel: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const title = payload.title.trim();
  const category = payload.category.trim() || "Geral";
  const periodLabel = payload.periodLabel.trim() || "2026";

  if (!title) {
    return { error: "Informe o nome da categoria/prêmio." };
  }

  const { error } = await supabase.from("awards").insert({
    title,
    category,
    period_label: periodLabel,
    status: "voting",
  });

  if (error) {
    console.error("[createAwardAction] erro:", error);
    return { error: `Erro ao criar prêmio: ${error.message}` };
  }

  revalidatePath("/awards");
  return {};
}

export async function voteAwardAction(
  awardId: string,
  nomineeId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { error } = await supabase.from("award_votes").upsert(
    {
      award_id: awardId,
      voter_id: user.id,
      nominee_id: nomineeId,
    },
    { onConflict: "award_id,voter_id" }
  );

  if (error) {
    console.error("[voteAwardAction] erro:", error);
    return { error: `Erro ao registrar voto: ${error.message}` };
  }

  revalidatePath("/awards");
  return {};
}

export async function revealAwardAction(
  awardId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: votes, error: votesErr } = await supabase
    .from("award_votes")
    .select("nominee_id")
    .eq("award_id", awardId);

  if (votesErr) {
    return { error: `Erro ao apurar votos: ${votesErr.message}` };
  }

  if (!votes || votes.length === 0) {
    return { error: "Ainda não há votos registrados nesta categoria." };
  }

  const counts = new Map<string, number>();
  for (const v of votes) {
    counts.set(v.nominee_id, (counts.get(v.nominee_id) ?? 0) + 1);
  }

  let winnerId: string | null = null;
  let maxVotes = -1;
  for (const [nomineeId, count] of counts.entries()) {
    if (count > maxVotes) {
      maxVotes = count;
      winnerId = nomineeId;
    }
  }

  const { error: updateErr } = await supabase
    .from("awards")
    .update({
      winner_id: winnerId,
      status: "revealed",
    })
    .eq("id", awardId);

  if (updateErr) {
    return { error: `Erro ao revelar vencedor: ${updateErr.message}` };
  }

  revalidatePath("/awards");
  revalidatePath("/profile");
  return {};
}
