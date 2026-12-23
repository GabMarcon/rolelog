"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Loader2,
  Pencil,
  Quote,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProfileSummary } from "@/lib/events";
import { cn } from "@/lib/utils";
import { deleteQuoteAction, updateQuoteAction } from "@/app/quotes/actions";

type SimpleEvent = {
  id: string;
  title: string;
  event_type: "role" | "trip";
  event_date: string;
};

export function EditQuoteDialog({
  quote,
  profiles,
  events,
}: {
  quote: {
    id: string;
    content: string;
    author_id: string | null;
    author_guest_name: string | null;
    event_id: string | null;
  };
  profiles: ProfileSummary[];
  events: SimpleEvent[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [content, setContent] = useState(quote.content);
  const [authorMode, setAuthorMode] = useState<"member" | "guest">(
    quote.author_id ? "member" : "guest"
  );
  const [authorId, setAuthorId] = useState(
    quote.author_id ?? profiles[0]?.id ?? ""
  );
  const [authorGuestName, setAuthorGuestName] = useState(
    quote.author_guest_name ?? ""
  );
  const [eventId, setEventId] = useState(quote.event_id ?? "");
  const [isPending, startTransition] = useTransition();

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast.error("Escreva a frase da pérola.");
      return;
    }

    startTransition(async () => {
      const res = await updateQuoteAction(quote.id, {
        content,
        authorId: authorMode === "member" ? authorId || null : null,
        authorGuestName: authorMode === "guest" ? authorGuestName : null,
        eventId: eventId || null,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Pérola atualizada.");
      setEditOpen(false);
      router.refresh();
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteQuoteAction(quote.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Pérola excluída.");
      setDeleteOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          aria-label="Editar pérola"
          className="flex size-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
        >
          <Pencil className="size-3.5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          aria-label="Excluir pérola"
          className="flex size-7 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 transition-colors hover:bg-red-500/20 hover:text-red-300"
        >
          <Trash2 className="size-3.5" strokeWidth={1.75} />
        </button>
      </div>

      {/* Modal Editar */}
      {editOpen && (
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
                  Editar Pérola
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor={`edit-quote-content-${quote.id}`}
                  className="text-xs font-medium text-zinc-300"
                >
                  A frase
                </label>
                <Textarea
                  id={`edit-quote-content-${quote.id}`}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                  rows={3}
                  className="resize-none rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50"
                />
              </div>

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

              <div className="space-y-1.5">
                <label
                  htmlFor={`edit-quote-event-${quote.id}`}
                  className="text-xs font-medium text-zinc-300"
                >
                  Rolê ou Viagem (opcional)
                </label>
                <select
                  id={`edit-quote-event-${quote.id}`}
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
                  "Salvar alterações"
                )}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Exclusão */}
      {deleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                <AlertTriangle className="size-5" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-50">
                  Excluir pérola?
                </h2>
                <p className="text-xs text-zinc-400">
                  Esta ação não pode ser desfeita.
                </p>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => setDeleteOpen(false)}
                className="flex-1 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-red-600 text-zinc-50 hover:bg-red-700"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    Excluindo...
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-1.5 size-4" strokeWidth={1.75} />
                    Excluir
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
