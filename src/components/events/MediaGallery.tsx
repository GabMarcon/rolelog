"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Film,
  Hourglass,
  ImagePlus,
  Loader2,
  Lock,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import {
  formatDayHeading,
  getDayKey,
  type EventType,
  type MediaItem,
  type ProfileSummary,
} from "@/lib/events";
import { cn } from "@/lib/utils";
import { saveEventMediaAction } from "@/app/events/actions";
import type { CustomStickerItem } from "@/app/stickers/actions";
import { MediaViewerModal } from "./MediaViewerModal";
import { EventStoriesModal } from "./EventStoriesModal";

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return "00:00:00";
  const totalSeconds = Math.floor(msRemaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, "0"))
    .join(":");
}

export function MediaGallery({
  eventId,
  eventTitle,
  eventDateLabel,
  soundtrackUrl,
  eventType,
  revealAt,
  media,
  currentUserId,
  currentUserProfile,
  stickers,
}: {
  eventId: string;
  eventTitle: string;
  eventDateLabel: string;
  soundtrackUrl: string | null;
  eventType: EventType;
  revealAt: string | null;
  media: MediaItem[];
  currentUserId: string;
  currentUserProfile: ProfileSummary;
  stickers: CustomStickerItem[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { uploadFiles, progress, isUploading } = useMediaUpload();
  const [activeMedia, setActiveMedia] = useState<MediaItem | null>(null);
  const [storiesOpen, setStoriesOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const revealMs = revealAt ? new Date(revealAt).getTime() : null;
  const isLocked = revealMs !== null && revealMs > nowMs;
  const remainingMs = revealMs !== null ? Math.max(0, revealMs - nowMs) : 0;

  useEffect(() => {
    if (!isLocked) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [isLocked]);

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const uploaded = await uploadFiles(files, `events/${eventId}`);
    e.target.value = "";

    if (uploaded.length === 0) return;

    const res = await saveEventMediaAction(
      eventId,
      uploaded.map((item) => ({
        url: item.publicUrl,
        type: item.type,
      }))
    );

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(
      uploaded.length === 1
        ? "Mídia adicionada ao álbum."
        : `${uploaded.length} mídias adicionadas ao álbum.`
    );
    router.refresh();
  };

  const groupedByDay = useMemo(() => {
    if (eventType !== "trip") return null;
    const map = new Map<string, { label: string; items: MediaItem[] }>();
    for (const item of media) {
      const key = getDayKey(item.created_at);
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          label: formatDayHeading(item.created_at),
          items: [item],
        });
      }
    }
    return Array.from(map.entries());
  }, [eventType, media]);

  const renderGrid = (items: MediaItem[]) => (
    <div className="grid grid-cols-3 gap-1.5">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={isLocked}
          onClick={() => !isLocked && setActiveMedia(item)}
          className={cn(
            "group relative aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900",
            !isLocked && "cursor-pointer"
          )}
        >
          {item.type === "video" ? (
            <div className="relative size-full">
              <video
                src={item.url}
                muted
                playsInline
                preload="metadata"
                className={cn(
                  "size-full object-cover",
                  isLocked && "scale-110 blur-2xl"
                )}
              />
              {!isLocked && (
                <span className="absolute right-1.5 bottom-1.5 flex size-6 items-center justify-center rounded-full bg-zinc-950/75 text-zinc-100">
                  <Film className="size-3.5" strokeWidth={1.75} />
                </span>
              )}
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.url}
              alt={item.caption ?? "Foto do rolê"}
              loading="lazy"
              className={cn(
                "size-full object-cover transition-transform duration-200",
                !isLocked && "group-hover:scale-105",
                isLocked && "scale-110 blur-2xl"
              )}
            />
          )}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Botão de upload em lote */}
      <div className="space-y-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          multiple
          onChange={handleFilesSelected}
          className="hidden"
        />

        <Button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="h-11 w-full rounded-2xl bg-pink-500 text-sm font-semibold text-zinc-50 hover:bg-pink-600"
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Enviando mídias ({progress}%)
            </>
          ) : (
            <>
              <ImagePlus className="mr-2 size-4" strokeWidth={1.75} />
              Subir fotos ou vídeos
            </>
          )}
        </Button>

        {isUploading && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-pink-500 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {!isLocked && media.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setStoriesOpen(true)}
            className="h-10 w-full rounded-2xl border-pink-500/35 bg-gradient-to-r from-pink-500/15 to-rose-500/15 text-xs font-semibold text-pink-200 hover:border-pink-400/50 hover:from-pink-500/25 hover:to-rose-500/25"
          >
            <Play className="mr-1.5 size-3.5 fill-current" />
            Assistir Rolê ({media.length}{" "}
            {media.length === 1 ? "destaque" : "destaques"})
          </Button>
        )}
      </div>

      {/* Banner de câmera descartável (quando bloqueado) */}
      {isLocked && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-pink-500/35 bg-pink-500/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-500/20 text-pink-300">
              <Hourglass className="size-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-zinc-100">
                <Lock className="size-3.5 text-pink-400" strokeWidth={2} />
                Modo Câmera Descartável
              </p>
              <p className="text-xs text-zinc-400">
                Você já pode subir fotos. Tudo será revelado em:
              </p>
            </div>
          </div>
          <span className="shrink-0 font-mono text-sm font-bold text-pink-300">
            {formatCountdown(remainingMs)}
          </span>
        </div>
      )}

      {/* Galeria */}
      {media.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-10 text-center">
          <Camera className="size-8 text-zinc-600" strokeWidth={1.5} />
          <p className="mt-3 text-sm font-medium text-zinc-300">
            Nenhuma mídia ainda
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Suba fotos ou vídeos curtos para montar o álbum deste registro.
          </p>
        </div>
      ) : groupedByDay ? (
        <div className="space-y-5">
          {groupedByDay.map(([dayKey, group]) => (
            <div key={dayKey} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                {group.label}
              </h3>
              {renderGrid(group.items)}
            </div>
          ))}
        </div>
      ) : (
        renderGrid(media)
      )}

      {activeMedia && (
        <MediaViewerModal
          media={activeMedia}
          eventId={eventId}
          currentUserId={currentUserId}
          currentUserProfile={currentUserProfile}
          initialStickers={stickers}
          onClose={() => {
            setActiveMedia(null);
            router.refresh();
          }}
        />
      )}

      {storiesOpen && !isLocked && media.length > 0 && (
        <EventStoriesModal
          eventTitle={eventTitle}
          eventDateLabel={eventDateLabel}
          soundtrackUrl={soundtrackUrl}
          media={media}
          onClose={() => setStoriesOpen(false)}
        />
      )}
    </div>
  );
}
