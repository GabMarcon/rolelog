import { redirect } from "next/navigation";
import { Camera, Gamepad2, Quote } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/server";
import { formatShortDate } from "@/lib/events";
import {
  QuoteQuiz,
  type QuoteQuizItem,
} from "@/components/games/QuoteQuiz";
import {
  PhotoDateQuiz,
  type PhotoQuizItem,
} from "@/components/games/PhotoDateQuiz";

export default async function GamesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: quotesRaw }, { data: profilesRaw }, { data: eventsRaw }] =
    await Promise.all([
      supabase
        .from("quotes")
        .select(
          `
          id,
          content,
          author_guest_name,
          author:author_id (
            nickname,
            name
          )
        `
        )
        .limit(100),
      supabase.from("profiles").select("nickname, name"),
      supabase
        .from("events")
        .select(
          `
          id,
          title,
          event_date,
          reveal_at,
          media (
            id,
            url,
            type
          )
        `
        )
        .order("event_date", { ascending: false })
        .limit(80),
    ]);

  const quotes: QuoteQuizItem[] = (quotesRaw ?? [])
    .map((q) => {
      const prof = Array.isArray(q.author) ? q.author[0] : q.author;
      const authorName =
        (prof?.nickname as string | undefined) ||
        (prof?.name as string | undefined) ||
        (q.author_guest_name as string | undefined) ||
        "";
      return {
        id: q.id as string,
        content: q.content as string,
        authorName: authorName.trim(),
      };
    })
    .filter((q) => Boolean(q.authorName));

  const authorSet = new Set<string>();
  for (const p of profilesRaw ?? []) {
    const label = ((p.nickname || p.name) as string | undefined)?.trim();
    if (label) authorSet.add(label);
  }
  for (const q of quotes) {
    authorSet.add(q.authorName);
  }
  const allAuthors = Array.from(authorSet);

  const nowMs = Date.now();
  const photos: PhotoQuizItem[] = [];
  const eventLabelsSet = new Set<string>();

  for (const ev of eventsRaw ?? []) {
    const isLocked =
      ev.reveal_at !== null && new Date(ev.reveal_at).getTime() > nowMs;
    if (isLocked) continue;

    const label = `${ev.title} (${formatShortDate(ev.event_date)})`;
    eventLabelsSet.add(label);

    const mediaList = Array.isArray(ev.media) ? ev.media : [];
    for (const m of mediaList) {
      if (m.type === "image") {
        photos.push({
          id: m.id as string,
          url: m.url as string,
          eventId: ev.id as string,
          eventLabel: label,
        });
      }
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-50">
          <Gamepad2 className="size-5 text-violet-400" strokeWidth={1.75} />
          Minigames do Grupo
        </h1>
        <p className="text-sm text-zinc-400">
          Teste a memória da galera na mesa de bar.
        </p>
      </div>

      <Tabs defaultValue="quotes" className="w-full">
        <TabsList className="grid w-full grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1">
          <TabsTrigger
            value="quotes"
            className="gap-1.5 rounded-xl text-xs font-semibold data-[state=active]:bg-violet-500 data-[state=active]:text-zinc-50"
          >
            <Quote className="size-3.5" strokeWidth={1.75} />
            Quem falou?
          </TabsTrigger>
          <TabsTrigger
            value="photos"
            className="gap-1.5 rounded-xl text-xs font-semibold data-[state=active]:bg-violet-500 data-[state=active]:text-zinc-50"
          >
            <Camera className="size-3.5" strokeWidth={1.75} />
            De quando foi?
          </TabsTrigger>
        </TabsList>

        <TabsContent value="quotes" className="mt-4">
          <QuoteQuiz quotes={quotes} allAuthors={allAuthors} />
        </TabsContent>

        <TabsContent value="photos" className="mt-4">
          <PhotoDateQuiz
            photos={photos}
            allEventLabels={Array.from(eventLabelsSet)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
