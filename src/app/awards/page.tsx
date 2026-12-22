import { redirect } from "next/navigation";
import { Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { ProfileSummary } from "@/lib/events";
import {
  AwardCard,
  NewAwardDialog,
  type AwardCardData,
} from "@/components/awards/AwardCard";

export default async function AwardsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: awardsRaw }, { data: profilesRaw }] = await Promise.all([
    supabase
      .from("awards")
      .select(
        `
        id,
        title,
        category,
        period_label,
        status,
        winner:winner_id (
          id,
          name,
          nickname,
          avatar_url
        ),
        award_votes (
          voter_id,
          nominee_id
        )
      `
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, name, nickname, avatar_url")
      .order("nickname", { ascending: true }),
  ]);

  const profiles = (profilesRaw ?? []) as ProfileSummary[];

  const awards: AwardCardData[] = (awardsRaw ?? []).map((row) => {
    const winnerProf = Array.isArray(row.winner) ? row.winner[0] : row.winner;
    const votes = Array.isArray(row.award_votes) ? row.award_votes : [];
    const myVote = votes.find((v) => v.voter_id === user.id);

    return {
      id: row.id,
      title: row.title,
      category: row.category,
      period_label: row.period_label,
      status: row.status as "voting" | "revealed",
      winner: (winnerProf ?? null) as ProfileSummary | null,
      totalVotes: votes.length,
      myVoteNomineeId: (myVote?.nominee_id as string | undefined) ?? null,
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-50">
            <Trophy className="size-5 text-amber-400" strokeWidth={1.75} />
            Oscar do Grupo
          </h1>
          <p className="text-sm text-zinc-400">
            Votações secretas e troféus oficiais da galera.
          </p>
        </div>

        <NewAwardDialog />
      </div>

      {awards.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <Trophy className="size-6" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-zinc-100">
            Nenhuma categoria criada ainda
          </h2>
          <p className="mt-1 max-w-xs text-xs text-zinc-400">
            Crie categorias como &ldquo;Melhor Foto&rdquo;, &ldquo;MVP do
            Churrasco&rdquo; ou &ldquo;Pior Decisão&rdquo; para o grupo votar.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {awards.map((award) => (
            <AwardCard key={award.id} award={award} profiles={profiles} />
          ))}
        </div>
      )}
    </div>
  );
}
