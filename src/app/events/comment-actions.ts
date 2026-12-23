"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendPushToGroup } from "@/lib/push";

export async function addEventCommentAction(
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
    .from("event_comments")
    .insert({
      event_id: eventId,
      user_id: user.id,
      content: trimmed,
    })
    .select("id, content, created_at, user_id")
    .single();

  if (error || !data) {
    console.error("[addEventCommentAction] erro:", error);
    return {
      error: `Erro ao enviar comentário: ${error?.message ?? "tente novamente."}`,
    };
  }

  void sendPushToGroup(user.id, {
    title: "Nova resenha no rolê",
    body: trimmed.slice(0, 90),
    url: `/events/${eventId}`,
  });

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/profile");
  return { comment: data };
}

export async function deleteEventCommentAction(
  commentId: string,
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
    .from("event_comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", user.id);

  if (error) {
    console.error("[deleteEventCommentAction] erro:", error);
    return { error: `Erro ao excluir comentário: ${error.message}` };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/profile");
  return {};
}
