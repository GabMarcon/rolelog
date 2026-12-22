"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  message?: string;
};

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();

  if (
    lower.includes("invalid login credentials") ||
    lower.includes("invalid_credentials")
  ) {
    return "Email ou senha inválidos.";
  }
  if (
    lower.includes("already been registered") ||
    lower.includes("user already registered") ||
    lower.includes("already exists")
  ) {
    return "Este email já está cadastrado. Tente entrar na aba Entrar.";
  }
  if (lower.includes("email rate limit exceeded") || lower.includes("rate limit")) {
    return "Limite temporário de tentativas atingido. Aguarde um momento e tente novamente.";
  }
  if (lower.includes("password should be at least") || lower.includes("weak password")) {
    return "A senha deve ter pelo menos 6 caracteres.";
  }
  if (lower.includes("invalid email") || lower.includes("unable to validate email")) {
    return "Informe um endereço de email válido.";
  }
  if (lower.includes("email not confirmed")) {
    return "Seu email ainda não foi confirmado.";
  }

  return `Erro de autenticação: ${message}`;
}

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    !url ||
    !serviceRoleKey ||
    serviceRoleKey === "COLE_SUA_SERVICE_ROLE_KEY_AQUI"
  ) {
    return null;
  }

  return createSupabaseAdminClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Preencha email e senha para entrar." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error("[signInAction] erro no login:", error);
    return { error: translateAuthError(error.message) };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const nickname = String(formData.get("nickname") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const inviteCode = String(formData.get("inviteCode") ?? "").trim();

  if (!name || !nickname || !email || !password || !inviteCode) {
    return { error: "Preencha todos os campos obrigatórios." };
  }

  if (password.length < 6) {
    return { error: "A senha deve ter pelo menos 6 caracteres." };
  }

  const expectedCode = (process.env.NEXT_PUBLIC_INVITE_CODE ?? "").trim();
  if (!expectedCode || inviteCode !== expectedCode) {
    return { error: "Código do grupo inválido." };
  }

  const admin = getAdminClient();
  if (!admin) {
    console.error("[signUpAction] SUPABASE_SERVICE_ROLE_KEY não configurada.");
    return {
      error:
        "Configuração do servidor incompleta (SUPABASE_SERVICE_ROLE_KEY ausente).",
    };
  }

  // 1. Cria usuário já confirmado via Admin API (evita email rate limit exceeded)
  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        nickname,
      },
    });

  if (createError || !created.user) {
    console.error("[signUpAction] erro ao criar usuário admin:", createError);
    return {
      error: translateAuthError(
        createError?.message ?? "Não foi possível criar a conta."
      ),
    };
  }

  // 2. Garante o registro em public.profiles imediatamente (sem depender só do trigger)
  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: created.user.id,
      name,
      nickname,
    },
    { onConflict: "id" }
  );

  if (profileError) {
    console.error("[signUpAction] erro ao fazer upsert em profiles:", profileError);
  }

  // 3. Autentica com o cliente SSR normal para gravar os cookies de sessão
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    console.error("[signUpAction] erro no signIn pós-cadastro:", signInError);
    return {
      error: translateAuthError(signInError.message),
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}
