"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Heart,
  Laugh,
  Loader2,
  MessageCircle,
  Send,
  Skull,
  Sticker,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  REACTION_KEYS,
  getInitials,
  type MediaInteractionItem,
  type MediaItem,
  type ProfileSummary,
  type ReactionKey,
} from "@/lib/events";
import { cn } from "@/lib/utils";
import { addCommentAction, toggleReactionAction } from "@/app/events/actions";
import {
  deleteStickerAction,
  type CustomStickerItem,
} from "@/app/stickers/actions";
import { StickerManagerDialog } from "@/components/stickers/StickerManagerDialog";

const REACTION_META: Record<
  ReactionKey,
  {
    label: string;
    Icon: typeof Flame;
    activeClass: string;
    iconClass: string;
  }
> = {
  fire: {
    label: "Fogo",
    Icon: Flame,
    activeClass: "border-orange-500/50 bg-orange-500/15 text-orange-300",
    iconClass: "text-orange-400",
  },
  heart: {
    label: "Curtiu",
    Icon: Heart,
    activeClass: "border-rose-500/50 bg-rose-500/15 text-rose-300",
    iconClass: "text-rose-400",
  },
  laugh: {
    label: "Riu",
    Icon: Laugh,
    activeClass: "border-amber-500/50 bg-amber-500/15 text-amber-300",
    iconClass: "text-amber-400",
  },
  skull: {
    label: "Morto",
    Icon: Skull,
    activeClass: "border-pink-500/50 bg-pink-500/15 text-pink-300",
    iconClass: "text-pink-400",
  },
  trophy: {
    label: "Lendário",
    Icon: Trophy,
    activeClass: "border-yellow-500/50 bg-yellow-500/15 text-yellow-300",
    iconClass: "text-yellow-400",
  },
};

export function MediaViewerModal({
  mediaList,
  activeIndex,
  onChangeIndex,
  eventId,
  currentUserId,
  currentUserProfile,
  initialStickers,
  onClose,
}: {
  mediaList: MediaItem[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  eventId: string;
  currentUserId: string;
  currentUserProfile: ProfileSummary;
  initialStickers: CustomStickerItem[];
  onClose: () => void;
}) {
  const media = mediaList[activeIndex] ?? mediaList[0];
  const [interactions, setInteractions] = useState<MediaInteractionItem[]>(
    media.interactions
  );
  const [stickers, setStickers] =
    useState<CustomStickerItem[]>(initialStickers);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingSticker, startDeleteTransition] = useTransition();
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    setInteractions(media.interactions);
    setCommentText("");
  }, [media.id, media.interactions]);

  const hasMultiple = mediaList.length > 1;
  const canGoPrev = activeIndex > 0;
  const canGoNext = activeIndex < mediaList.length - 1;

  const goPrev = () => {
    if (canGoPrev) onChangeIndex(activeIndex - 1);
  };

  const goNext = () => {
    if (canGoNext) onChangeIndex(activeIndex + 1);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.clientX - touchStartX.current;
    const deltaY = touch.clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(deltaX) < 50 || Math.abs(deltaX) < Math.abs(deltaY)) return;
    if (deltaX < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const res = await fetch(media.url);
      if (!res.ok) throw new Error("Falha ao baixar arquivo.");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const ext =
        media.type === "video"
          ? media.url.split(".").pop()?.split("?")[0] || "mp4"
          : media.url.split(".").pop()?.split("?")[0] || "webp";
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `role-${media.id.slice(0, 8)}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      window.open(media.url, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  const reactions = interactions.filter((i) => i.type === "reaction");
  const comments = interactions.filter((i) => i.type === "comment");

  // Reações de figurinha que já existem nesta foto (agrupadas)
  const usedStickerReactions = stickers
    .map((sticker) => {
      const key = `sticker:${sticker.id}`;
      const count = reactions.filter((r) => r.content === key).length;
      const active = reactions.some(
        (r) => r.content === key && r.user_id === currentUserId
      );
      return { sticker, key, count, active };
    })
    .filter((entry) => entry.count > 0);

  const handleToggleReaction = async (key: string) => {
    const previous = interactions;
    const hadSame = reactions.some(
      (r) => r.user_id === currentUserId && r.content === key
    );

    // Otimista: remove qualquer reação anterior do usuário nesta mídia (máx 1)
    setInteractions((prev) => {
      const withoutMyReactions = prev.filter(
        (i) => !(i.type === "reaction" && i.user_id === currentUserId)
      );
      if (hadSame) return withoutMyReactions;
      return [
        ...withoutMyReactions,
        {
          id: `temp-${Date.now()}-${key}`,
          media_id: media.id,
          user_id: currentUserId,
          type: "reaction",
          content: key,
          created_at: new Date().toISOString(),
          profile: currentUserProfile,
        },
      ];
    });

    const res = await toggleReactionAction(media.id, eventId, key);
    if (res.error) {
      toast.error(res.error);
      setInteractions(previous);
    }
  };

  const handleDeleteSticker = (stickerId: string) => {
    startDeleteTransition(async () => {
      const res = await deleteStickerAction(stickerId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setStickers((prev) => prev.filter((s) => s.id !== stickerId));
      setInteractions((prev) =>
        prev.filter(
          (i) => !(i.type === "reaction" && i.content === `sticker:${stickerId}`)
        )
      );
      setConfirmDeleteId(null);
      toast.success("Figurinha excluída.");
    });
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || sendingComment) return;

    const tempId = `temp-comment-${Date.now()}`;
    const optimistic: MediaInteractionItem = {
      id: tempId,
      media_id: media.id,
      user_id: currentUserId,
      type: "comment",
      content: trimmed,
      created_at: new Date().toISOString(),
      profile: currentUserProfile,
    };

    setInteractions((prev) => [...prev, optimistic]);
    setCommentText("");
    setSendingComment(true);

    const res = await addCommentAction(media.id, eventId, trimmed);
    setSendingComment(false);

    if (res.error || !res.comment) {
      toast.error(res.error ?? "Erro ao enviar comentário.");
      setInteractions((prev) => prev.filter((i) => i.id !== tempId));
      return;
    }

    setInteractions((prev) =>
      prev.map((i) =>
        i.id === tempId
          ? {
              ...i,
              id: res.comment!.id,
              created_at: res.comment!.created_at,
            }
          : i
      )
    );
  };

  const uploaderName =
    media.profile?.nickname || media.profile?.name || "Membro";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-zinc-950/95 backdrop-blur-md"
    >
      {/* Topo */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Avatar className="size-8 border border-zinc-800">
            {media.profile?.avatar_url && (
              <AvatarImage
                src={media.profile.avatar_url}
                alt={uploaderName}
                className="object-cover"
              />
            )}
            <AvatarFallback className="bg-zinc-800 text-xs font-semibold text-zinc-200">
              {getInitials(uploaderName)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold text-zinc-100">
              {uploaderName}
            </p>
            {media.caption && (
              <p className="text-xs text-zinc-400">{media.caption}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasMultiple && (
            <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 tabular-nums">
              {activeIndex + 1} / {mediaList.length}
            </span>
          )}

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            aria-label="Baixar mídia"
            className="flex size-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-50 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="size-4 animate-spin" strokeWidth={2} />
            ) : (
              <Download className="size-4" strokeWidth={2} />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualizador"
            className="flex size-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-50"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Mídia com swipe horizontal e setas discretas */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative mx-auto flex w-full max-w-md flex-1 items-center justify-center overflow-hidden bg-black px-2 py-3"
      >
        {hasMultiple && canGoPrev && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Mídia anterior"
            className="absolute left-2 z-20 flex size-9 items-center justify-center rounded-full border border-white/15 bg-zinc-950/70 text-zinc-100 backdrop-blur-sm transition-colors hover:bg-zinc-900"
          >
            <ChevronLeft className="size-5" strokeWidth={2} />
          </button>
        )}

        {media.type === "video" ? (
          <video
            key={media.id}
            src={media.url}
            controls
            autoPlay
            playsInline
            className="max-h-[48dvh] w-full rounded-xl object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={media.id}
            src={media.url}
            alt={media.caption ?? "Mídia do rolê"}
            className="max-h-[48dvh] w-full rounded-xl object-contain"
          />
        )}

        {hasMultiple && canGoNext && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Próxima mídia"
            className="absolute right-2 z-20 flex size-9 items-center justify-center rounded-full border border-white/15 bg-zinc-950/70 text-zinc-100 backdrop-blur-sm transition-colors hover:bg-zinc-900"
          >
            <ChevronRight className="size-5" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Reações limpas + Figurinhas usadas + Comentários */}
      <div className="mx-auto flex w-full max-w-md flex-col gap-2.5 border-t border-zinc-800 bg-zinc-950 px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {/* Linha principal: 5 reações padrão + botão Álbum de Figurinhas */}
        <div className="flex items-center gap-1.5">
          {REACTION_KEYS.map((key) => {
            const { label, Icon, activeClass, iconClass } = REACTION_META[key];
            const count = reactions.filter((r) => r.content === key).length;
            const active = reactions.some(
              (r) => r.content === key && r.user_id === currentUserId
            );

            return (
              <button
                key={key}
                type="button"
                onClick={() => handleToggleReaction(key)}
                aria-label={label}
                className={cn(
                  "flex h-9 flex-1 items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-all active:scale-95",
                  active
                    ? activeClass
                    : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                )}
              >
                <Icon
                  className={cn("size-4", active ? iconClass : "text-zinc-400")}
                  strokeWidth={1.75}
                />
                {count > 0 && <span>{count}</span>}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-label="Abrir álbum de figurinhas"
            title="Figurinhas do grupo"
            className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-pink-500/35 bg-pink-500/10 px-3 text-xs font-semibold text-pink-300 transition-colors hover:bg-pink-500/20"
          >
            <Sticker className="size-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Figurinhas já usadas como reação nesta foto */}
        {usedStickerReactions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {usedStickerReactions.map(({ sticker, key, count, active }) => (
              <button
                key={sticker.id}
                type="button"
                onClick={() => handleToggleReaction(key)}
                title={sticker.name}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-full border px-2 text-xs font-semibold transition-all active:scale-95",
                  active
                    ? "border-pink-500/60 bg-pink-500/20 text-pink-200"
                    : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sticker.url}
                  alt={sticker.name}
                  className="size-5 rounded object-contain"
                />
                <span>{count}</span>
              </button>
            ))}
          </div>
        )}

        {/* Lista de comentários */}
        <div className="max-h-32 space-y-2 overflow-y-auto pr-1">
          {comments.length === 0 ? (
            <p className="flex items-center justify-center gap-1.5 py-2 text-xs text-zinc-500">
              <MessageCircle className="size-3.5" strokeWidth={1.75} />
              Nenhum comentário ainda.
            </p>
          ) : (
            comments.map((comment) => {
              const author =
                comment.profile?.nickname || comment.profile?.name || "Membro";
              return (
                <div
                  key={comment.id}
                  className="rounded-xl border border-zinc-800/80 bg-zinc-900/70 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-zinc-200">{author}</span>{" "}
                  <span className="text-zinc-300">{comment.content}</span>
                </div>
              );
            })
          )}
        </div>

        {/* Input de comentário */}
        <form onSubmit={handleSendComment} className="flex gap-2">
          <Input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onFocus={(e) => {
              const el = e.currentTarget;
              setTimeout(() => {
                el.scrollIntoView({ behavior: "smooth", block: "center" });
              }, 250);
            }}
            placeholder="Adicionar um comentário..."
            className="scroll-mb-24 rounded-xl border-zinc-800 bg-zinc-900 text-base text-zinc-50 placeholder:text-zinc-500"
          />
          <Button
            type="submit"
            disabled={sendingComment || !commentText.trim()}
            className="shrink-0 rounded-xl bg-pink-500 text-zinc-50 hover:bg-pink-600"
          >
            {sendingComment ? (
              <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <Send className="size-4" strokeWidth={1.75} />
            )}
          </Button>
        </form>
      </div>

      {/* Álbum / Seletor de Figurinhas (Bottom Sheet z-[60]) */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-zinc-950/80 p-3 backdrop-blur-sm sm:items-center"
        >
          <div className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sticker className="size-4 text-pink-400" strokeWidth={1.75} />
                <h3 className="text-sm font-bold text-zinc-50">
                  Figurinhas do Grupo
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <StickerManagerDialog
                  onStickerCreated={(newSticker) =>
                    setStickers((prev) => [newSticker, ...prev])
                  }
                />
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setPickerOpen(false);
                  }}
                  aria-label="Fechar álbum de figurinhas"
                  className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              </div>
            </div>

            {stickers.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 px-4 py-8 text-center text-xs text-zinc-400">
                Nenhuma figurinha ainda. Toque no botão + acima para criar a
                primeira do grupo.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-4 gap-2">
                {stickers.map((sticker) => {
                  const key = `sticker:${sticker.id}`;
                  const isMine = sticker.created_by === currentUserId;
                  const active = reactions.some(
                    (r) => r.content === key && r.user_id === currentUserId
                  );
                  const isConfirming = confirmDeleteId === sticker.id;

                  return (
                    <div
                      key={sticker.id}
                      className={cn(
                        "relative flex flex-col items-center rounded-xl border p-2 transition-colors",
                        active
                          ? "border-pink-500/60 bg-pink-500/15"
                          : "border-zinc-800 bg-zinc-950/80"
                      )}
                    >
                      {isMine && !isConfirming && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(sticker.id);
                          }}
                          aria-label={`Excluir figurinha ${sticker.name}`}
                          className="absolute top-1 right-1 z-10 flex size-5 items-center justify-center rounded-md bg-zinc-900/90 text-zinc-400 hover:text-red-400"
                        >
                          <Trash2 className="size-3" strokeWidth={2} />
                        </button>
                      )}

                      {isConfirming ? (
                        <div className="flex h-20 w-full flex-col items-center justify-center gap-1.5 text-center">
                          <span className="text-[10px] font-semibold text-red-300">
                            Excluir?
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={deletingSticker}
                              onClick={() => handleDeleteSticker(sticker.id)}
                              className="rounded-md bg-red-600 px-2 py-1 text-[10px] font-semibold text-white"
                            >
                              {deletingSticker ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                "Sim"
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={deletingSticker}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md bg-zinc-800 px-2 py-1 text-[10px] text-zinc-300"
                            >
                              Não
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            void handleToggleReaction(key);
                            setPickerOpen(false);
                          }}
                          className="flex w-full flex-col items-center gap-1"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sticker.url}
                            alt={sticker.name}
                            className="size-14 object-contain"
                          />
                          <span className="w-full truncate text-center text-[10px] font-medium text-zinc-300">
                            {sticker.name}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
