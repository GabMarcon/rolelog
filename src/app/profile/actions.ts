"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ProfileActionState = {
  error?: string;
  success?: string;
};

export async function updateNicknameAction(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  const pixKey = String(formData.get("pix_key") ?? "").trim() || null;

  if (!nickname || nickname.length < 2) {
    return { error: "O apelido deve ter pelo menos 2 caracteres." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("profiles")
    .update({ nickname, pix_key: pixKey })
    .eq("id", user.id);

  if (error) {
    console.error("[updateNicknameAction] erro:", error);
    return { error: `Não foi possível atualizar o perfil: ${error.message}` };
  }

  revalidatePath("/profile");
  revalidatePath("/", "layout");
  return { success: "Perfil atualizado com sucesso." };
}

export async function updateAvatarAction(
  avatarUrl: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Não autenticado." };
  }

  const trimmed = avatarUrl.trim();
  if (!trimmed) {
    return { error: "URL da foto inválida." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: trimmed })
    .eq("id", user.id);

  if (error) {
    console.error("[updateAvatarAction] erro:", error);
    return { error: `Erro ao salvar foto de perfil: ${error.message}` };
  }

  revalidatePath("/profile");
  revalidatePath("/");
  revalidatePath("/quotes");
  return {};
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
