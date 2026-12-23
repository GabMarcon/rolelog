"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Quote, User, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProfileSummary } from "@/lib/events";
import { cn } from "@/lib/utils";
import { createQuoteAction } from "@/app/quotes/actions";

type SimpleEvent = {
  id: string;
  title: string;
  event_type: "role" | "trip";
  event_date: string;
};

export function NewQuoteDialog({
  profiles,
  events,
}: {
  profiles: ProfileSummary[];
  events: SimpleEvent[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [authorMode, setAuthorMode] = useState<"member" | "guest">("member");
  const [authorId, setAuthorId] = useState<string>(profiles[0]?.id ?? "");
  const [authorGuestName, setAuthorGuestName] = useState("");
  const [eventId, setEventId] = useState("");
  const [isPending, startTransition] = useTransition();

  const resetForm = () => {
    setContent("");
    setAuthorMode("member");
    setAuthorId(profiles[0]?.id ?? "");
    setAuthorGuestName("");
    setEventId("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast.error("Escreva a pérola antes de salvar.");
      return;
    }

    startTransition(async () => {
      const res = await createQuoteAction({
        content,
        authorId: authorMode === "member" ? authorId || null : null,
        authorGuestName: authorMode === "guest" ? authorGuestName : null,
        eventId: eventId || null,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Pérola registrada no mural.");
      resetForm();
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      {/* Botão flutuante (+) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 mx-auto flex w-full max-w-md justify-end px-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Registrar nova pérola"
          className="pointer-events-auto flex size-13 items-center justify-center rounded-2xl bg-pink-500 text-zinc-50 shadow-xl shadow-pink-500/30 transition-transform hover:bg-pink-600 active:scale-95"
        >
          <Plus className="size-6" strokeWidth={2.25} />
        </button>
      </div>

      {/* Modal */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/80 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
                  <Quote className="size-4" strokeWidth={1.75} />
                </div>
                <h2 className="text-base font-semibold text-zinc-50">
                  Nova Pérola
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="quote-content"
                  className="text-xs font-medium text-zinc-300"
                >
                  A frase
                </label>
                <Textarea
                  id="quote-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                  rows={3}
                  placeholder="Digite exatamente o que foi dito..."
                  className="resize-none rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              {/* Autor: Membro ou Convidado */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-zinc-300">
                  Quem disse?
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthorMode("member")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-colors",
                      authorMode === "member"
                        ? "border-pink-500 bg-pink-500/15 text-pink-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400"
                    )}
                  >
                    <User className="size-3.5" strokeWidth={1.75} />
                    Membro
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthorMode("guest")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-colors",
                      authorMode === "guest"
                        ? "border-pink-500 bg-pink-500/15 text-pink-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400"
                    )}
                  >
                    <Users className="size-3.5" strokeWidth={1.75} />
                    Convidado
                  </button>
                </div>

                {authorMode === "member" ? (
                  <select
                    value={authorId}
                    onChange={(e) => setAuthorId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base text-zinc-100 focus:border-pink-500 focus:outline-none"
                  >
                    {profiles.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.nickname || profile.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    value={authorGuestName}
                    onChange={(e) => setAuthorGuestName(e.target.value)}
                    placeholder="Nome do convidado"
                    className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                  />
                )}
              </div>

              {/* Rolê / Viagem vinculado */}
              <div className="space-y-1.5">
                <label
                  htmlFor="quote-event"
                  className="text-xs font-medium text-zinc-300"
                >
                  Rolê ou Viagem (opcional)
                </label>
                <select
                  id="quote-event"
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base text-zinc-100 focus:border-pink-500 focus:outline-none"
                >
                  <option value="">Sem vínculo</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="h-11 w-full rounded-xl bg-pink-500 text-sm font-semibold text-zinc-50 hover:bg-pink-600"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar Pérola"
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
