"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Dices,
  Image as ImageIcon,
  ListChecks,
  Loader2,
  Shuffle,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { getInitials, type ProfileSummary } from "@/lib/events";
import { cn } from "@/lib/utils";
import {
  completeChallengeWithProofAction,
  drawChallengeAction,
  failChallengeAction,
  type ChallengeDifficulty,
  type EventChallengeStatus,
} from "@/app/events/challenge-actions";
import {
  ChallengeCatalogDialog,
  type CatalogChallengeItem,
} from "@/components/challenges/ChallengeCatalogDialog";

export type EventChallengeItem = {
  id: string;
  user_id: string;
  title: string;
  status: EventChallengeStatus;
  difficulty: ChallengeDifficulty;
  points: number;
  created_at: string;
  profile: ProfileSummary | null;
  proofMedia: {
    id: string;
    url: string;
    type: "image" | "video";
  } | null;
};

const DIFFICULTY_META: Record<
  ChallengeDifficulty,
  { label: string; className: string }
> = {
  easy: {
    label: "Fácil",
    className: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  },
  medium: {
    label: "Médio",
    className: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  },
  hard: {
    label: "Difícil",
    className: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  },
};

export function EventChallenges({
  eventId,
  currentUserId,
  challenges,
  catalog,
}: {
  eventId: string;
  currentUserId: string;
  challenges: EventChallengeItem[];
  catalog: CatalogChallengeItem[];
}) {
  const router = useRouter();
  const [drawing, startDrawTransition] = useTransition();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [catalogMode, setCatalogMode] = useState<"catalog" | "pick" | null>(
    null
  );

  // Dialog "Cumpri" com prova opcional
  const [completingItem, setCompletingItem] =
    useState<EventChallengeItem | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const { uploadFile, isUploading } = useMediaUpload();

  // Lightbox de "Ver prova"
  const [viewingProof, setViewingProof] = useState<{
    title: string;
    url: string;
    type: "image" | "video";
  } | null>(null);

  const myActive = challenges.filter(
    (c) => c.user_id === currentUserId && c.status === "active"
  );
  const othersOrResolved = challenges.filter(
    (c) => !(c.user_id === currentUserId && c.status === "active")
  );

  const handleDraw = () => {
    startDrawTransition(async () => {
      const res = await drawChallengeAction(eventId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Novo desafio sorteado!");
      router.refresh();
    });
  };

  const resetProofModal = () => {
    setCompletingItem(null);
    setProofFile(null);
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofPreview(null);
  };

  const handleConfirmComplete = async () => {
    if (!completingItem) return;
    setUpdatingId(completingItem.id);

    let proofPayload: { url: string; type: "image" | "video" } | null = null;

    if (proofFile) {
      const uploaded = await uploadFile(proofFile, `events/${eventId}`);
      if (!uploaded) {
        setUpdatingId(null);
        return;
      }
      proofPayload = { url: uploaded.publicUrl, type: uploaded.type };
    }

    const res = await completeChallengeWithProofAction({
      eventChallengeId: completingItem.id,
      eventId,
      challengeTitle: completingItem.title,
      proof: proofPayload,
    });

    setUpdatingId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(`Desafio cumprido (+${completingItem.points} pts)!`);
    resetProofModal();
    router.refresh();
  };

  const handleFail = async (id: string) => {
    setUpdatingId(id);
    const res = await failChallengeAction(id, eventId);
    setUpdatingId(null);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Desafio marcado como arregou.");
    router.refresh();
  };

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Dices className="size-4 text-pink-400" strokeWidth={1.75} />
          Desafios
        </h2>

        <button
          type="button"
          onClick={() => setCatalogMode("catalog")}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
        >
          <BookOpen className="size-3" strokeWidth={2} />
          Ver catálogo
        </button>
      </div>

      {/* Dois botões principais: Sortear e Escolher */}
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          disabled={drawing}
          onClick={handleDraw}
          className="h-10 rounded-xl bg-pink-500 text-xs font-semibold text-zinc-50 hover:bg-pink-600"
        >
          {drawing ? (
            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
          ) : (
            <Shuffle className="mr-1.5 size-3.5" strokeWidth={2} />
          )}
          Sortear
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => setCatalogMode("pick")}
          className="h-10 rounded-xl border-zinc-700 bg-zinc-950 text-xs font-semibold text-zinc-100 hover:bg-zinc-800"
        >
          <ListChecks className="mr-1.5 size-3.5" strokeWidth={2} />
          Escolher
        </Button>
      </div>

      {/* Meus desafios ativos */}
      {myActive.length > 0 && (
        <div className="space-y-2.5 pt-1">
          {myActive.map((item) => {
            const diff =
              DIFFICULTY_META[item.difficulty] ?? DIFFICULTY_META.medium;
            const busy = updatingId === item.id;
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-xl border border-pink-500/35 bg-pink-500/10 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-pink-300">
                    Seu desafio ativo
                  </span>
                  <Badge
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                      diff.className
                    )}
                  >
                    {diff.label} · {item.points} pts
                  </Badge>
                </div>

                <p className="text-sm font-semibold leading-snug text-zinc-50">
                  {item.title}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => setCompletingItem(item)}
                    className="h-9 rounded-xl bg-emerald-600 text-xs font-semibold text-zinc-50 hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="mr-1.5 size-3.5" strokeWidth={2} />
                    Cumpri
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => handleFail(item.id)}
                    className="h-9 rounded-xl border-red-500/35 bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <XCircle className="mr-1.5 size-3.5" strokeWidth={2} />
                    Arreguei
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Desafios dos outros membros e concluídos */}
      {othersOrResolved.length > 0 && (
        <div className="space-y-2 border-t border-zinc-800/80 pt-3">
          {othersOrResolved.map((item) => {
            const memberName =
              item.profile?.nickname || item.profile?.name || "Membro";
            return (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3"
              >
                <Avatar className="mt-0.5 size-7 shrink-0 border border-zinc-800">
                  {item.profile?.avatar_url && (
                    <AvatarImage
                      src={item.profile.avatar_url}
                      alt={memberName}
                      className="object-cover"
                    />
                  )}
                  <AvatarFallback className="bg-zinc-800 text-[10px] font-bold text-zinc-200">
                    {getInitials(memberName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-zinc-200">
                      {memberName}
                    </span>

                    {item.status === "completed" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="size-3" strokeWidth={2} />
                        +{item.points} pts
                      </span>
                    ) : item.status === "failed" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-300">
                        <XCircle className="size-3" strokeWidth={2} />
                        Arregou
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        <Clock className="size-3" strokeWidth={2} />
                        Em andamento
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-400">
                    {item.title}
                  </p>

                  {item.proofMedia && (
                    <button
                      type="button"
                      onClick={() =>
                        setViewingProof({
                          title: item.title,
                          url: item.proofMedia!.url,
                          type: item.proofMedia!.type,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-pink-300 hover:border-pink-500/40"
                    >
                      <ImageIcon className="size-3" strokeWidth={1.75} />
                      Ver prova
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Catálogo / Escolha */}
      <ChallengeCatalogDialog
        open={catalogMode !== null}
        mode={catalogMode ?? "catalog"}
        eventId={eventId}
        currentUserId={currentUserId}
        catalog={catalog}
        onClose={() => setCatalogMode(null)}
      />

      {/* Modal "Cumpri" com Prova do Crime opcional */}
      {completingItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90dvh] w-full max-w-sm space-y-4 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-zinc-50">
                  Registrar conquista
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {completingItem.title}
                </p>
              </div>
              <button
                type="button"
                onClick={resetProofModal}
                aria-label="Fechar"
                className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <input
              ref={proofInputRef}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (proofPreview) URL.revokeObjectURL(proofPreview);
                setProofFile(file);
                setProofPreview(URL.createObjectURL(file));
              }}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => proofInputRef.current?.click()}
              className="flex h-36 w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-zinc-700 bg-zinc-950 text-zinc-400 transition-colors hover:border-pink-500/50 hover:text-zinc-200"
            >
              {proofPreview && proofFile ? (
                proofFile.type.startsWith("video/") ? (
                  <video
                    src={proofPreview}
                    muted
                    playsInline
                    className="size-full object-cover"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={proofPreview}
                    alt="Prévia da prova"
                    className="size-full object-cover"
                  />
                )
              ) : (
                <>
                  <Camera className="size-6" strokeWidth={1.75} />
                  <span className="text-xs font-medium">
                    Anexar foto ou vídeo de prova (opcional)
                  </span>
                </>
              )}
            </button>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isUploading || updatingId !== null}
                onClick={resetProofModal}
                className="flex-1 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-300"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={isUploading || updatingId !== null}
                onClick={handleConfirmComplete}
                className="flex-1 rounded-xl bg-emerald-600 text-zinc-50 hover:bg-emerald-700"
              >
                {isUploading || updatingId !== null ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-1.5 size-4" strokeWidth={2} />
                    Confirmar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Ver Prova */}
      {viewingProof && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-zinc-950/95 backdrop-blur-md"
        >
          <div className="mx-auto flex w-full max-w-md items-center justify-between border-b border-zinc-800 px-4 py-3">
            <p className="truncate pr-3 text-xs font-semibold text-zinc-200">
              Prova: {viewingProof.title}
            </p>
            <button
              type="button"
              onClick={() => setViewingProof(null)}
              aria-label="Fechar prova"
              className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300"
            >
              <X className="size-4" strokeWidth={2} />
            </button>
          </div>
          <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center p-4">
            {viewingProof.type === "video" ? (
              <video
                src={viewingProof.url}
                controls
                autoPlay
                playsInline
                className="max-h-[75dvh] w-full rounded-xl object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={viewingProof.url}
                alt={viewingProof.title}
                className="max-h-[75dvh] w-full rounded-xl object-contain"
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
