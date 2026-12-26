import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, Plane, Quote, Sparkles } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { createClient } from "@/lib/supabase/server";
import {
  formatShortDate,
  getInitials,
  type ProfileSummary,
} from "@/lib/events";
import { NewQuoteDialog } from "@/components/quotes/NewQuoteDialog";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { EditQuoteDialog } from "@/components/quotes/EditQuoteDialog";

export default async function QuotesPage() {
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
          author_id,
          author_guest_name,
          event_id,
          submitted_by,
          created_at,
          author:author_id (
            id,
            name,
            nickname,
            avatar_url
          ),
          event:event_id (
            id,
            title,
            event_type,
            event_date
          )
        `
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, name, nickname, avatar_url")
        .order("nickname", { ascending: true }),
      supabase
        .from("events")
        .select("id, title, event_type, event_date")
        .order("event_date", { ascending: false })
        .limit(40),
    ]);

  const quotes = (quotesRaw ?? []).map((row) => {
    const authorProf = Array.isArray(row.author) ? row.author[0] : row.author;
    const linkedEvent = Array.isArray(row.event) ? row.event[0] : row.event;

    return {
      id: row.id,
      content: row.content,
      author_id: row.author_id as string | null,
      author_guest_name: row.author_guest_name as string | null,
      event_id: row.event_id as string | null,
      submitted_by: row.submitted_by as string,
      created_at: row.created_at,
      authorName:
        authorProf?.nickname ||
        authorProf?.name ||
        row.author_guest_name ||
        "Anônimo",
      authorAvatarUrl: (authorProf?.avatar_url as string | null) ?? null,
      isGuest: !authorProf && Boolean(row.author_guest_name),
      event: linkedEvent
        ? {
            id: linkedEvent.id as string,
            title: linkedEvent.title as string,
            event_type: linkedEvent.event_type as "role" | "trip",
            event_date: linkedEvent.event_date as string,
          }
        : null,
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-50">
            Mural de Pérolas
          </h1>
          <p className="text-sm text-zinc-400">
            Frases históricas que não podem cair no esquecimento.
          </p>
        </div>
        <RefreshButton label="Atualizar pérolas" />
      </div>

      {quotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-400 ring-1 ring-pink-500/30">
            <Quote className="size-6" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-zinc-100">
            Nenhuma pérola registrada
          </h2>
          <p className="mt-1 max-w-xs text-xs text-zinc-400">
            Toque no botão + para eternizar a primeira frase marcante do grupo.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {quotes.map((quote) => {
            const formattedDate = new Intl.DateTimeFormat("pt-BR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              timeZone: "America/Sao_Paulo",
            })
              .format(new Date(quote.created_at))
              .replace(/\.$/, "");

            return (
              <article
                key={quote.id}
                className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5"
              >
                <Quote
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 -right-2 size-24 text-pink-500/[0.07]"
                  strokeWidth={1.25}
                />

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <blockquote className="text-base leading-relaxed font-semibold tracking-tight text-zinc-50">
                    &ldquo;{quote.content}&rdquo;
                  </blockquote>

                  {quote.submitted_by === user.id && (
                    <EditQuoteDialog
                      quote={{
                        id: quote.id,
                        content: quote.content,
                        author_id: quote.author_id,
                        author_guest_name: quote.author_guest_name,
                        event_id: quote.event_id,
                      }}
                      profiles={(profilesRaw ?? []) as ProfileSummary[]}
                      events={(eventsRaw ?? []).map((e) => ({
                        id: e.id,
                        title: e.title,
                        event_type: e.event_type as "role" | "trip",
                        event_date: e.event_date,
                      }))}
                    />
                  )}
                </div>

                <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
                  <div className="flex items-center gap-2">
                    <Avatar className="size-6 border border-zinc-800">
                      {quote.authorAvatarUrl && (
                        <AvatarImage
                          src={quote.authorAvatarUrl}
                          alt={quote.authorName}
                          className="object-cover"
                        />
                      )}
                      <AvatarFallback className="bg-pink-500/15 text-[10px] font-bold text-pink-300">
                        {getInitials(quote.authorName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold text-zinc-200">
                      {quote.authorName}
                    </span>
                    {quote.isGuest && (
                      <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                        Convidado
                      </span>
                    )}
                  </div>

                  <span className="flex items-center gap-1 text-[11px] text-zinc-500">
                    <Calendar className="size-3" strokeWidth={1.75} />
                    {quote.event
                      ? formatShortDate(quote.event.event_date)
                      : formattedDate}
                  </span>
                </div>

                {quote.event && (
                  <div className="relative z-10 mt-2.5">
                    <Link
                      href={`/events/${quote.event.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-pink-500/40 hover:text-zinc-100"
                    >
                      {quote.event.event_type === "trip" ? (
                        <Plane
                          className="size-3 text-sky-400"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Sparkles
                          className="size-3 text-pink-400"
                          strokeWidth={1.75}
                        />
                      )}
                      <span>{quote.event.title}</span>
                    </Link>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <NewQuoteDialog
        profiles={(profilesRaw ?? []) as ProfileSummary[]}
        events={
          (eventsRaw ?? []).map((e) => ({
            id: e.id,
            title: e.title,
            event_type: e.event_type as "role" | "trip",
            event_date: e.event_date,
          }))
        }
      />
    </div>
  );
}
