"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createPollAction } from "@/app/polls/actions";

export function NewPollDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [isPending, startTransition] = useTransition();

  const updateOption = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addOption = () => {
    if (options.length >= 4) return;
    setOptions((prev) => [...prev, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createPollAction({ title, options });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Enquete lançada no topo do feed!");
      setTitle("");
      setOptions(["", ""]);
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-pink-500/35 bg-pink-500/15 px-3 py-1.5 text-xs font-semibold text-pink-200 transition-colors hover:bg-pink-500/25"
      >
        <CalendarPlus className="size-3.5" strokeWidth={2} />
        Bora?
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-50">
                <CalendarPlus
                  className="size-4 text-pink-400"
                  strokeWidth={1.75}
                />
                Lançar enquete &ldquo;Bora?&rdquo;
              </h2>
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
                  htmlFor="poll-title"
                  className="text-xs font-medium text-zinc-300"
                >
                  Qual é a boa?
                </label>
                <Input
                  id="poll-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Ex: Sexta-feira à noite"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Opções (2 a 4)
                  </span>
                  {options.length < 4 && (
                    <button
                      type="button"
                      onClick={addOption}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-pink-400 hover:text-pink-300"
                    >
                      <Plus className="size-3" strokeWidth={2} />
                      Adicionar opção
                    </button>
                  )}
                </div>

                {options.map((opt, idx) => (
                  <div key={idx} className="flex gap-2">
                    <Input
                      value={opt}
                      onChange={(e) => updateOption(idx, e.target.value)}
                      required
                      placeholder={`Opção ${idx + 1} (local ou data)`}
                      className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        aria-label="Remover opção"
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="size-4" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="h-11 w-full rounded-xl bg-pink-500 text-sm font-semibold text-zinc-50 hover:bg-pink-600"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Publicando...
                  </>
                ) : (
                  "Publicar enquete"
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
