import { redirect } from "next/navigation";
import { Calendar, Mail, Users, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/server";
import { getAllPlayerCardStats } from "@/lib/gamification";
import { PlayerCard } from "@/components/profile/PlayerCard";
import { StorageUsageCard } from "@/components/profile/StorageUsageCard";
import { PendingDebtsSection } from "@/components/expenses/PendingDebtsSection";
import { getUserPendingDebts } from "@/lib/pending-debts";
import { ProfileForm } from "./ProfileForm";
import { AvatarUploader } from "./AvatarUploader";
import { PushToggle } from "./PushToggle";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, allCards, pendingDebts] = await Promise.all([
    supabase
      .from("profiles")
      .select("name, nickname, avatar_url, pix_key, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    getAllPlayerCardStats(),
    getUserPendingDebts(user.id),
  ]);

  const myCard = allCards.find((c) => c.userId === user.id) ?? null;
  const completedCount = myCard?.challengesCompleted ?? 0;
  const failedCount = myCard?.challengesFailed ?? 0;
  const challengePoints = myCard?.challengePoints ?? 0;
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
                className="rounded-lg bg-pink-500/15 text-pink-300"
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

      {/* Cartinha de Perfil + Elenco do Grupo */}
      {allCards.length > 0 && (
        <Tabs defaultValue="mine" className="w-full">
          <TabsList className="grid w-full grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1">
            <TabsTrigger
              value="mine"
              className="rounded-xl text-xs font-semibold data-[state=active]:bg-pink-500 data-[state=active]:text-zinc-50"
            >
              Minha Cartinha
            </TabsTrigger>
            <TabsTrigger
              value="squad"
              className="gap-1.5 rounded-xl text-xs font-semibold data-[state=active]:bg-pink-500 data-[state=active]:text-zinc-50"
            >
              <Users className="size-3.5" strokeWidth={1.75} />
              Elenco ({allCards.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="mine" className="mt-3">
            {myCard && <PlayerCard stats={myCard} />}
          </TabsContent>

          <TabsContent value="squad" className="mt-3 space-y-3">
            {allCards.map((card) => (
              <PlayerCard key={card.userId} stats={card} compact />
            ))}
          </TabsContent>
        </Tabs>
      )}

      <Card className="rounded-2xl border-zinc-800 bg-zinc-900/80">
        <CardContent className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
              <Zap className="size-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-400">
                Desafios Cumpridos
              </p>
              <p className="text-xl font-bold text-zinc-50">
                {completedCount}{" "}
                <span className="text-sm font-semibold text-pink-400">
                  ({challengePoints} pts)
                </span>
              </p>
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

      <PendingDebtsSection summary={pendingDebts} variant="profile" />

      <PushToggle />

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
          <ProfileForm
            currentNickname={nickname}
            currentPixKey={(profile?.pix_key as string | null) ?? null}
          />
        </CardContent>
      </Card>

      <StorageUsageCard />
    </div>
  );
}
