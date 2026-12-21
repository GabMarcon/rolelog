"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createQuoteAction(payload: {
  content: string;
  authorId: string | null;
  authorGuestName: string | null;
  eventId: string | null;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const content = payload.content.trim();
  if (!content) {
    return { error: "Escreva a frase da pérola." };
  }

  const authorId = payload.authorId || null;
  const authorGuestName = authorId
    ? null
    : payload.authorGuestName?.trim() || null;

  if (!authorId && !authorGuestName) {
    return { error: "Selecione um membro ou informe o nome do convidado." };
  }

  const { error } = await supabase.from("quotes").insert({
    content,
    author_id: authorId,
    author_guest_name: authorGuestName,
    event_id: payload.eventId || null,
    submitted_by: user.id,
  });

  if (error) {
    return { error: "Não foi possível salvar a pérola." };
  }

  revalidatePath("/quotes");
  revalidatePath("/wrapped");
  return {};
}
