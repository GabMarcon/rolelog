import { redirect } from "next/navigation";
import { Calendar, Mail, User } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, nickname, avatar_url, created_at")
    .eq("id", user.id)
    .maybeSingle();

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
          <Avatar className="size-14 border border-zinc-800 bg-zinc-950">
            <AvatarFallback className="bg-violet-500/15 text-base font-bold text-violet-300">
              {getInitials(nickname || name) || (
                <User className="size-5" strokeWidth={1.75} />
              )}
            </AvatarFallback>
          </Avatar>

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
