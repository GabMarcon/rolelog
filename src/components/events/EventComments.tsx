"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getInitials, type ProfileSummary } from "@/lib/events";
import {
  addEventCommentAction,
  deleteEventCommentAction,
} from "@/app/events/comment-actions";

export type EventCommentItem = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile: ProfileSummary | null;
};

function formatCommentTime(iso: string): string {
  const date = new Date(iso);
  const datePart = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "America/Sao_Paulo",
  })
    .format(date)
    .replace(/\.$/, "");
  const timePart = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
  return `${datePart} · ${timePart}`;
}

export function EventComments({
  eventId,
  currentUserId,
  currentUserProfile,
  initialComments,
}: {
  eventId: string;
  currentUserId: string;
  currentUserProfile: ProfileSummary;
  initialComments: EventCommentItem[];
}) {
  const router = useRouter();
  const [comments, setComments] = useState<EventCommentItem[]>(initialComments);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: EventCommentItem = {
      id: tempId,
      user_id: currentUserId,
      content: trimmed,
      created_at: new Date().toISOString(),
      profile: currentUserProfile,
    };

    setComments((prev) => [...prev, optimistic]);
    setText("");
    setSending(true);

    const res = await addEventCommentAction(eventId, trimmed);
    setSending(false);

    if (res.error || !res.comment) {
      toast.error(res.error ?? "Erro ao enviar comentário.");
      setComments((prev) => prev.filter((c) => c.id !== tempId));
      return;
    }

    setComments((prev) =>
      prev.map((c) =>
        c.id === tempId
          ? { ...c, id: res.comment!.id, created_at: res.comment!.created_at }
          : c
      )
    );
    router.refresh();
  };

  const handleDelete = async (commentId: string) => {
    const previous = comments;
    setComments((prev) => prev.filter((c) => c.id !== commentId));

    const res = await deleteEventCommentAction(commentId, eventId);
    if (res.error) {
      toast.error(res.error);
      setComments(previous);
      return;
    }

    toast.success("Comentário removido.");
    router.refresh();
  };

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <MessageSquare
            className="size-4 text-pink-400"
            strokeWidth={1.75}
          />
          Resenha do Rolê
        </h2>
        <span className="text-[11px] text-zinc-500">
          {comments.length}{" "}
          {comments.length === 1 ? "comentário" : "comentários"}
        </span>
      </div>

      {comments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/40 px-4 py-5 text-center text-xs text-zinc-500">
          Nenhuma resenha ainda. Puxe o assunto aqui!
        </p>
      ) : (
        <div className="space-y-2.5">
          {comments.map((comment) => {
            const authorName =
              comment.profile?.nickname || comment.profile?.name || "Membro";
            const isMine = comment.user_id === currentUserId;

            return (
              <div
                key={comment.id}
                className="flex items-start gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3"
              >
                <Avatar className="mt-0.5 size-7 shrink-0 border border-zinc-800">
                  {comment.profile?.avatar_url && (
                    <AvatarImage
                      src={comment.profile.avatar_url}
                      alt={authorName}
                      className="object-cover"
                    />
                  )}
                  <AvatarFallback className="bg-zinc-800 text-[10px] font-bold text-zinc-200">
                    {getInitials(authorName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-zinc-200">
                      {authorName}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[10px] text-zinc-500">
                        {formatCommentTime(comment.created_at)}
                      </span>
                      {isMine && !comment.id.startsWith("temp-") && (
                        <button
                          type="button"
                          onClick={() => handleDelete(comment.id)}
                          aria-label="Excluir comentário"
                          className="text-zinc-500 transition-colors hover:text-red-400"
                        >
                          <Trash2 className="size-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    {comment.content}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2 pt-1">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={(e) => {
            const el = e.currentTarget;
            setTimeout(() => {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 250);
          }}
          placeholder="Mandar uma resenha sobre o rolê..."
          className="scroll-mb-28 rounded-xl border-zinc-800 bg-zinc-950 text-base text-zinc-50 placeholder:text-zinc-500"
        />
        <Button
          type="submit"
          disabled={sending || !text.trim()}
          className="shrink-0 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-zinc-50 hover:from-pink-600 hover:to-rose-600"
        >
          {sending ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <Send className="size-4" strokeWidth={1.75} />
          )}
        </Button>
      </form>
    </section>
  );
}
