"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type CustomStickerItem = {
  id: string;
  name: string;
  url: string;
};

export async function createStickerAction(payload: {
  name: string;
  url: string;
}): Promise<{ sticker?: CustomStickerItem; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const name = payload.name.trim();
  const url = payload.url.trim();

  if (!name || !url) {
    return { error: "Informe um nome e selecione uma imagem para a figurinha." };
  }

  const { data, error } = await supabase
    .from("custom_stickers")
    .insert({
      name,
      url,
      created_by: user.id,
    })
    .select("id, name, url")
    .single();

  if (error || !data) {
    console.error("[createStickerAction] erro:", error);
    return {
      error: `Erro ao salvar figurinha: ${error?.message ?? "tente novamente."}`,
    };
  }

  revalidatePath("/", "layout");
  return { sticker: data as CustomStickerItem };
}
