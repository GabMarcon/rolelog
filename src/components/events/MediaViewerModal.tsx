"use client";

import { useState } from "react";
import {
  Flame,
  Heart,
  Laugh,
  MessageCircle,
  Send,
  Skull,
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
import type { CustomStickerItem } from "@/app/stickers/actions";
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
  media,
  eventId,
  currentUserId,
  currentUserProfile,
  initialStickers,
  onClose,
}: {
  media: MediaItem;
  eventId: string;
  currentUserId: string;
  currentUserProfile: ProfileSummary;
  initialStickers: CustomStickerItem[];
  onClose: () => void;
}) {
  const [interactions, setInteractions] = useState<MediaInteractionItem[]>(
    media.interactions
  );
  const [stickers, setStickers] = useState<CustomStickerItem[]>(initialStickers);
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  const reactions = interactions.filter((i) => i.type === "reaction");
  const comments = interactions.filter((i) => i.type === "comment");

  const handleToggleReaction = async (key: string) => {
    const existing = reactions.find(
      (r) => r.user_id === currentUserId && r.content === key
    );

    if (existing) {
      setInteractions((prev) => prev.filter((i) => i.id !== existing.id));
    } else {
      const optimistic: MediaInteractionItem = {
        id: `temp-${Date.now()}-${key}`,
        media_id: media.id,
        user_id: currentUserId,
        type: "reaction",
        content: key,
        created_at: new Date().toISOString(),
        profile: currentUserProfile,
      };
      setInteractions((prev) => [...prev, optimistic]);
    }

    const res = await toggleReactionAction(media.id, eventId, key);
    if (res.error) {
      toast.error(res.error);
      setInteractions(media.interactions);
    }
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
      className="fixed inset-0 z-50 flex flex-col bg-zinc-950/95 backdrop-blur-md"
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

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar visualizador"
          className="flex size-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-50"
        >
          <X className="size-4" strokeWidth={2} />
        </button>
      </div>

      {/* Mídia */}
      <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center overflow-hidden bg-black px-2 py-3">
        {media.type === "video" ? (
          <video
            src={media.url}
            controls
            autoPlay
            playsInline
            className="max-h-[50dvh] w-full rounded-xl object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={media.url}
            alt={media.caption ?? "Mídia do rolê"}
            className="max-h-[50dvh] w-full rounded-xl object-contain"
          />
        )}
      </div>

      {/* Reações rápidas em SVG + Figurinhas do grupo + Comentários */}
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 border-t border-zinc-800 bg-zinc-950 px-4 pt-3 pb-5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
                  "flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all active:scale-95",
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

          {stickers.map((sticker) => {
            const key = `sticker:${sticker.id}`;
            const count = reactions.filter((r) => r.content === key).length;
            const active = reactions.some(
              (r) => r.content === key && r.user_id === currentUserId
            );

            return (
              <button
                key={sticker.id}
                type="button"
                onClick={() => handleToggleReaction(key)}
                aria-label={sticker.name}
                title={sticker.name}
                className={cn(
                  "flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-all active:scale-95",
                  active
                    ? "border-pink-500/60 bg-pink-500/20 text-pink-200"
                    : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sticker.url}
                  alt={sticker.name}
                  className="size-6 rounded-md object-cover"
                />
                {count > 0 && <span>{count}</span>}
              </button>
            );
          })}

          <StickerManagerDialog
            onStickerCreated={(newSticker) =>
              setStickers((prev) => [newSticker, ...prev])
            }
          />
        </div>

        {/* Lista de comentários */}
        <div className="max-h-36 space-y-2 overflow-y-auto pr-1">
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
            placeholder="Adicionar um comentário..."
            className="rounded-xl border-zinc-800 bg-zinc-900 text-zinc-50 placeholder:text-zinc-500"
          />
          <Button
            type="submit"
            disabled={sendingComment || !commentText.trim()}
            className="shrink-0 rounded-xl bg-pink-500 text-zinc-50 hover:bg-pink-600"
          >
            <Send className="size-4" strokeWidth={1.75} />
          </Button>
        </form>
      </div>
    </div>
  );
}
