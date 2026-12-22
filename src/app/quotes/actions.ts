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

  const authorId = payload.authorId?.trim() || null;
  const authorGuestName = authorId
    ? null
    : payload.authorGuestName?.trim() || null;
  const eventId = payload.eventId?.trim() || null;

  if (!authorId && !authorGuestName) {
    return { error: "Selecione um membro ou informe o nome do convidado." };
  }

  // Garante que o perfil do usuário exista antes de referenciar submitted_by
  const fallbackName =
    (user.user_metadata?.name as string | undefined)?.trim() ||
    user.email?.split("@")[0] ||
    "Membro";
  const fallbackNickname =
    (user.user_metadata?.nickname as string | undefined)?.trim() ||
    fallbackName;

  await supabase.from("profiles").upsert(
    {
      id: user.id,
      name: fallbackName,
      nickname: fallbackNickname,
    },
    { onConflict: "id", ignoreDuplicates: true }
  );

  const { error } = await supabase.from("quotes").insert({
    content,
    author_id: authorId,
    author_guest_name: authorGuestName,
    event_id: eventId,
    submitted_by: user.id,
  });

  if (error) {
    console.error("[createQuoteAction] erro ao salvar pérola:", error);
    return { error: `Não foi possível salvar a pérola: ${error.message}` };
  }

  revalidatePath("/quotes");
  revalidatePath("/wrapped");
  return {};
}
