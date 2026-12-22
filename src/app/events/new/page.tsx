import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EventForm } from "@/components/events/EventForm";
import type { ProfileSummary } from "@/lib/events";

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; location?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profiles }, params] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, name, nickname, avatar_url")
      .order("nickname", { ascending: true }),
    searchParams,
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-50">
          Novo registro
        </h1>
        <p className="text-sm text-zinc-400">
          Salve um rolê ou viagem para o álbum do grupo.
        </p>
      </div>

      <EventForm
        profiles={(profiles ?? []) as ProfileSummary[]}
        currentUserId={user.id}
        prefillTitle={params.title}
        prefillLocation={params.location}
      />
    </div>
  );
}
