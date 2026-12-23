"use server";

import { revalidatePath } from "next/cache";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { createClient } from "@/lib/supabase/server";
import { r2Client, R2_BUCKET_NAME, R2_PUBLIC_URL } from "@/lib/r2";

export type CustomStickerItem = {
  id: string;
  name: string;
  url: string;
  created_by: string;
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
    .select("id, name, url, created_by")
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

export async function deleteStickerAction(
  stickerId: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("custom_stickers")
    .select("id, url, created_by")
    .eq("id", stickerId)
    .maybeSingle();

  if (fetchErr || !existing) {
    return { error: "Figurinha não encontrada." };
  }

  if (existing.created_by !== user.id) {
    return { error: "Apenas quem criou esta figurinha pode excluí-la." };
  }

  // Tenta remover o arquivo do Cloudflare R2 sem travar a exclusão no banco
  if (existing.url && R2_PUBLIC_URL && existing.url.startsWith(`${R2_PUBLIC_URL}/`)) {
    const key = existing.url.slice(R2_PUBLIC_URL.length + 1);
    if (key) {
      try {
        await r2Client.send(
          new DeleteObjectCommand({
            Bucket: R2_BUCKET_NAME,
            Key: key,
          })
        );
      } catch (r2Err) {
        console.error("[deleteStickerAction] aviso ao remover do R2:", r2Err);
      }
    }
  }

  // Remove reações que apontavam para esta figurinha
  await supabase
    .from("interactions")
    .delete()
    .eq("type", "reaction")
    .eq("content", `sticker:${stickerId}`);

  const { error: delErr } = await supabase
    .from("custom_stickers")
    .delete()
    .eq("id", stickerId)
    .eq("created_by", user.id);

  if (delErr) {
    console.error("[deleteStickerAction] erro ao excluir:", delErr);
    return { error: `Erro ao excluir figurinha: ${delErr.message}` };
  }

  revalidatePath("/", "layout");
  return {};
}
