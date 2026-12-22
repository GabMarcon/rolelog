import { redirect } from "next/navigation";
import { Calendar, Mail, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "./ProfileForm";
import { AvatarUploader } from "./AvatarUploader";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: myChallenges }] = await Promise.all([
    supabase
      .from("profiles")
      .select("name, nickname, avatar_url, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("event_challenges")
      .select("status")
      .eq("user_id", user.id),
  ]);

  const completedCount = (myChallenges ?? []).filter(
    (c) => c.status === "completed"
  ).length;
  const failedCount = (myChallenges ?? []).filter(
    (c) => c.status === "failed"
  ).length;
  const resolvedTotal = completedCount + failedCount;
  const successRate =
    resolvedTotal > 0 ? Math.round((completedCount / resolvedTotal) * 100) : 0;

  const name =
    profile?.name ??
    (user.user_metadata?.name as string | undefined) ??
    "Membro";
  const nickname =
    profile?.nickname ??
    (user.user_metadata?.nickname as string | undefined) ??
    name;
  const createdAt = profile?.created_at ?? user.created_at;
  const memberSince = createdAt
    ? new Intl.DateTimeFormat("pt-BR", {
        month: "long",
        year: "numeric",
      }).format(new Date(createdAt))
    : null;

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-zinc-800 bg-zinc-900/80">
        <CardHeader className="flex flex-row items-center gap-4">
          <AvatarUploader
            currentAvatarUrl={profile?.avatar_url ?? null}
            displayName={nickname || name}
          />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="truncate text-lg text-zinc-50">
                {nickname}
              </CardTitle>
              <Badge
                variant="secondary"
                className="rounded-lg bg-violet-500/15 text-violet-300"
              >
                Membro
              </Badge>
            </div>
            <CardDescription className="truncate text-zinc-400">
              {name}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-2 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <Mail className="size-3.5 text-zinc-500" strokeWidth={1.75} />
            <span className="truncate">{user.email}</span>
          </div>
          {memberSince && (
            <div className="flex items-center gap-2">
              <Calendar className="size-3.5 text-zinc-500" strokeWidth={1.75} />
              <span>No grupo desde {memberSince}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-zinc-800 bg-zinc-900/80">
        <CardContent className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <Zap className="size-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-400">
                Desafios Cumpridos
              </p>
              <p className="text-xl font-bold text-zinc-50">{completedCount}</p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-medium text-zinc-400">Taxa de sucesso</p>
            <p className="text-lg font-bold text-emerald-400">
              {resolvedTotal > 0 ? `${successRate}%` : "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-zinc-800 bg-zinc-900/80">
        <CardHeader>
          <CardTitle className="text-base text-zinc-50">
            Configurações do perfil
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Atualize como seu apelido aparece nos rolês e pérolas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm currentNickname={nickname} />
        </CardContent>
      </Card>
    </div>
  );
}
