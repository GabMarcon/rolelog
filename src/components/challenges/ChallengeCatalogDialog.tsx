"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Dices,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getInitials, type ProfileSummary } from "@/lib/events";
import { cn } from "@/lib/utils";
import {
  deleteOrArchiveChallengeAction,
  pickChallengeAction,
  suggestChallengeAction,
  updateChallengeAction,
  type ChallengeDifficulty,
} from "@/app/events/challenge-actions";

export type CatalogChallengeItem = {
  id: string;
  title: string;
  difficulty: ChallengeDifficulty;
  created_by: string | null;
  creatorName: string | null;
  completers: ProfileSummary[];
  completedByMe: boolean;
  activeInThisEvent: boolean;
};

const DIFFICULTY_META: Record<
  ChallengeDifficulty,
  { label: string; points: number; className: string }
> = {
  easy: {
    label: "Fácil",
    points: 10,
    className: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  },
  medium: {
    label: "Médio",
    points: 25,
    className: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  },
  hard: {
    label: "Difícil",
    points: 50,
    className: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  },
};

type FilterType = "all" | ChallengeDifficulty;

export function ChallengeCatalogDialog({
  open,
  mode,
  eventId,
  currentUserId,
  catalog,
  onClose,
}: {
  open: boolean;
  mode: "catalog" | "pick";
  eventId: string;
  currentUserId: string;
  catalog: CatalogChallengeItem[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterType>("all");
  const [showSuggest, setShowSuggest] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDiff, setNewDiff] = useState<ChallengeDifficulty>("medium");

  const [editingItem, setEditingItem] = useState<CatalogChallengeItem | null>(
    null
  );
  const [editTitle, setEditTitle] = useState("");
  const [editDiff, setEditDiff] = useState<ChallengeDifficulty>("medium");

  const [deletingItem, setDeletingItem] = useState<CatalogChallengeItem | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  if (!open) return null;

  const filtered = catalog.filter((item) =>
    filter === "all" ? true : item.difficulty === filter
  );

  const handleSuggest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    startTransition(async () => {
      const res = await suggestChallengeAction({
        title: newTitle,
        difficulty: newDiff,
        eventId,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Desafio adicionado ao catálogo!");
      setNewTitle("");
      setNewDiff("medium");
      setShowSuggest(false);
      router.refresh();
    });
  };

  const handlePick = (challengeId: string) => {
    startTransition(async () => {
      const res = await pickChallengeAction(eventId, challengeId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Desafio selecionado para este rolê!");
      onClose();
      router.refresh();
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editTitle.trim()) return;
    startTransition(async () => {
      const res = await updateChallengeAction({
        challengeId: editingItem.id,
        title: editTitle,
        difficulty: editDiff,
        eventId,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Desafio atualizado.");
      setEditingItem(null);
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!deletingItem) return;
    startTransition(async () => {
      const res = await deleteOrArchiveChallengeAction({
        challengeId: deletingItem.id,
        eventId,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.archived) {
        toast.success(
          "Desafio arquivado para manter as conquistas da galera."
        );
      } else {
        toast.success("Desafio excluído.");
      }
      setDeletingItem(null);
      router.refresh();
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col bg-zinc-950/95 backdrop-blur-md"
    >
      {/* Topo */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between border-b border-zinc-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
            {mode === "pick" ? (
              <Dices className="size-4" strokeWidth={1.75} />
            ) : (
              <BookOpen className="size-4" strokeWidth={1.75} />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-zinc-50">
              {mode === "pick" ? "Escolher Desafio" : "Catálogo de Desafios"}
            </h2>
            <p className="text-[11px] text-zinc-400">
              {catalog.length} desafios disponíveis
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSuggest((s) => !s)}
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-violet-500 px-2.5 text-xs font-semibold text-zinc-50 hover:bg-violet-600"
          >
            <Plus className="size-3.5" strokeWidth={2} />
            Sugerir
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar catálogo"
            className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-50"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Filtros + Sugerir */}
      <div className="mx-auto w-full max-w-md space-y-3 border-b border-zinc-800/80 px-4 py-3">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { value: "all", label: "Todos" },
              { value: "easy", label: "Fácil · 10 pts" },
              { value: "medium", label: "Médio · 25 pts" },
              { value: "hard", label: "Difícil · 50 pts" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                filter === tab.value
                  ? "border-violet-500 bg-violet-500/20 text-violet-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {showSuggest && (
          <form
            onSubmit={handleSuggest}
            className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3"
          >
            <Textarea
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
              rows={2}
              placeholder="Descreva o novo desafio..."
              className="resize-none rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {(["easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setNewDiff(lvl)}
                  className={cn(
                    "rounded-lg border py-1.5 text-[11px] font-semibold",
                    newDiff === lvl
                      ? DIFFICULTY_META[lvl].className
                      : "border-zinc-800 bg-zinc-950 text-zinc-400"
                  )}
                >
                  {DIFFICULTY_META[lvl].label} · {DIFFICULTY_META[lvl].points}
                </button>
              ))}
            </div>
            <Button
              type="submit"
              disabled={isPending}
              className="h-9 w-full rounded-xl bg-violet-500 text-xs font-semibold text-zinc-50 hover:bg-violet-600"
            >
              {isPending ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : null}
              Salvar no catálogo
            </Button>
          </form>
        )}
      </div>

      {/* Lista de Desafios */}
      <div className="mx-auto flex-1 w-full max-w-md space-y-2.5 overflow-y-auto px-4 py-4">
        {filtered.map((item) => {
          const meta = DIFFICULTY_META[item.difficulty] ?? DIFFICULTY_META.medium;
          const isCreator = item.created_by === currentUserId;

          return (
            <div
              key={item.id}
              className={cn(
                "space-y-2.5 rounded-2xl border p-3.5",
                item.completedByMe
                  ? "border-emerald-500/25 bg-zinc-900/60"
                  : "border-zinc-800 bg-zinc-900/80"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                      meta.className
                    )}
                  >
                    {meta.label} · {meta.points} pts
                  </Badge>
                  <span className="text-[11px] text-zinc-500">
                    {item.creatorName ?? "Oficial do Role"}
                  </span>
                </div>

                {isCreator && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(item);
                        setEditTitle(item.title);
                        setEditDiff(item.difficulty);
                      }}
                      aria-label="Editar desafio"
                      className="flex size-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
                    >
                      <Pencil className="size-3" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      aria-label="Excluir desafio"
                      className="flex size-7 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="size-3" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>

              <p className="text-sm font-semibold leading-snug text-zinc-100">
                {item.title}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1">
                {/* Pilha de avatares de quem já cumpriu */}
                <div className="flex items-center gap-2">
                  {item.completers.length > 0 ? (
                    <div className="flex -space-x-1.5">
                      {item.completers.slice(0, 5).map((prof) => {
                        const lbl = prof.nickname || prof.name;
                        return (
                          <Avatar
                            key={prof.id}
                            className="size-6 border-2 border-zinc-900"
                          >
                            {prof.avatar_url && (
                              <AvatarImage
                                src={prof.avatar_url}
                                alt={lbl}
                                className="object-cover"
                              />
                            )}
                            <AvatarFallback className="bg-zinc-800 text-[9px] font-bold text-zinc-200">
                              {getInitials(lbl)}
                            </AvatarFallback>
                          </Avatar>
                        );
                      })}
                      {item.completers.length > 5 && (
                        <span className="flex size-6 items-center justify-center rounded-full border-2 border-zinc-900 bg-zinc-800 text-[9px] font-bold text-zinc-300">
                          +{item.completers.length - 5}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-zinc-500">
                      Ninguém cumpriu ainda
                    </span>
                  )}
                </div>

                {/* Status / Botão Encarar */}
                {item.completedByMe ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    {mode === "pick" ? (
                      <Lock className="size-3" strokeWidth={2} />
                    ) : (
                      <CheckCircle2 className="size-3" strokeWidth={2} />
                    )}
                    {mode === "pick" ? "Já concluído" : "Concluído"}
                  </span>
                ) : item.activeInThisEvent ? (
                  <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-1 text-[11px] font-semibold text-violet-300">
                    Ativo agora
                  </span>
                ) : mode === "pick" ? (
                  <Button
                    type="button"
                    disabled={isPending}
                    onClick={() => handlePick(item.id)}
                    className="h-8 rounded-xl bg-violet-500 px-3 text-xs font-semibold text-zinc-50 hover:bg-violet-600"
                  >
                    Encarar
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sub-modal Editar */}
      {editingItem && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/85 p-4">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-sm space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-5"
          >
            <h3 className="text-base font-semibold text-zinc-50">
              Editar desafio
            </h3>
            <Textarea
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              required
              rows={3}
              className="resize-none rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {(["easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEditDiff(lvl)}
                  className={cn(
                    "rounded-lg border py-1.5 text-xs font-semibold",
                    editDiff === lvl
                      ? DIFFICULTY_META[lvl].className
                      : "border-zinc-800 bg-zinc-950 text-zinc-400"
                  )}
                >
                  {DIFFICULTY_META[lvl].label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingItem(null)}
                className="flex-1 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-300"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="flex-1 rounded-xl bg-violet-500 text-zinc-50"
              >
                Salvar
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Sub-modal Excluir */}
      {deletingItem && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/85 p-4">
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="text-base font-semibold text-zinc-50">
              Excluir desafio?
            </h3>
            <p className="text-xs text-zinc-400">
              Se algum membro já tiver cumprido este desafio, ele será arquivado
              para preservar as conquistas do grupo.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletingItem(null)}
                className="flex-1 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-300"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-red-600 text-zinc-50 hover:bg-red-700"
              >
                Confirmar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
