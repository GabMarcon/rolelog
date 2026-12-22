"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteEventAction } from "@/app/events/actions";

export function EventHeaderActions({
  eventId,
  eventTitle,
  isCreator,
}: {
  eventId: string;
  eventTitle: string;
  isCreator: boolean;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteEventAction(eventId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Registro excluído permanentemente.");
      setConfirmOpen(false);
      router.push("/");
      router.refresh();
    });
  };

  return (
    <>
      <div className="flex items-center gap-1.5">
        <Link
          href={`/events/${eventId}/edit`}
          aria-label="Editar registro"
          className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50"
        >
          <Pencil className="size-3.5" strokeWidth={1.75} />
        </Link>

        {isCreator && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            aria-label="Excluir registro"
            className="flex size-8 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 transition-colors hover:bg-red-500/20 hover:text-red-300"
          >
            <Trash2 className="size-3.5" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {confirmOpen && (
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
                  Excluir registro?
                </h2>
                <p className="text-xs text-zinc-400">{eventTitle}</p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-300">
              Todas as fotos, vídeos, comentários, reações e dados vinculados a
              este evento serão removidos permanentemente. Esta ação não pode
              ser desfeita.
            </p>

            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => setConfirmOpen(false)}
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
