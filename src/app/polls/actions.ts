"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sendPushToGroup } from "@/lib/push";

export async function createPollAction(payload: {
  title: string;
  options: string[];
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const title = payload.title.trim();
  const cleanOptions = payload.options.map((o) => o.trim()).filter(Boolean);

  if (!title) {
    return { error: "Informe um título para a enquete." };
  }

  if (cleanOptions.length < 2) {
    return { error: "Adicione pelo menos 2 opções." };
  }

  const { data: poll, error: pollErr } = await supabase
    .from("polls")
    .insert({
      title,
      created_by: user.id,
      status: "open",
    })
    .select("id")
    .single();

  if (pollErr || !poll) {
    console.error("[createPollAction] erro ao criar enquete:", pollErr);
    return { error: `Erro ao criar enquete: ${pollErr?.message ?? ""}` };
  }

  const { error: optErr } = await supabase.from("poll_options").insert(
    cleanOptions.map((label) => ({
      poll_id: poll.id,
      label,
      votes: [],
    }))
  );

  if (optErr) {
    console.error("[createPollAction] erro ao criar opções:", optErr);
    return { error: `Erro ao salvar opções: ${optErr.message}` };
  }

  void sendPushToGroup(user.id, {
    title: "Nova enquete Bora?",
    body: `${title} — vote agora!`,
    url: "/",
  });

  revalidatePath("/");
  return {};
}

export async function votePollOptionAction(
  pollId: string,
  optionId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: options, error: fetchErr } = await supabase
    .from("poll_options")
    .select("id, votes")
    .eq("poll_id", pollId);

  if (fetchErr || !options) {
    return { error: "Não foi possível carregar as opções." };
  }

  for (const opt of options) {
    const currentVotes = Array.isArray(opt.votes) ? (opt.votes as string[]) : [];
    const hasVotedHere = currentVotes.includes(user.id);

    if (opt.id === optionId) {
      const nextVotes = hasVotedHere
        ? currentVotes.filter((id) => id !== user.id)
        : [...currentVotes, user.id];

      const { error } = await supabase
        .from("poll_options")
        .update({ votes: nextVotes })
        .eq("id", opt.id);

      if (error) {
        return { error: `Erro ao registrar voto: ${error.message}` };
      }
    } else if (hasVotedHere) {
      const nextVotes = currentVotes.filter((id) => id !== user.id);
      await supabase
        .from("poll_options")
        .update({ votes: nextVotes })
        .eq("id", opt.id);
    }
  }

  revalidatePath("/");
  return {};
}

export async function convertPollToEventAction(
  pollId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: poll } = await supabase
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
    .eq("id", pollId)
    .maybeSingle();

  if (!poll) {
    return { error: "Enquete não encontrada." };
  }

  const options = Array.isArray(poll.poll_options) ? poll.poll_options : [];
  const sorted = [...options].sort((a, b) => {
    const lenA = Array.isArray(a.votes) ? a.votes.length : 0;
    const lenB = Array.isArray(b.votes) ? b.votes.length : 0;
    return lenB - lenA;
  });

  const winnerLabel = (sorted[0]?.label as string | undefined) ?? "";

  const { error: updateErr } = await supabase
    .from("polls")
    .update({ status: "converted" })
    .eq("id", pollId);

  if (updateErr) {
    return { error: `Erro ao fechar enquete: ${updateErr.message}` };
  }

  revalidatePath("/");

  const params = new URLSearchParams();
  params.set("title", poll.title);
  if (winnerLabel) params.set("location", winnerLabel);

  redirect(`/events/new?${params.toString()}`);
}
