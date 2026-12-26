"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Camera,
  CloudOff,
  Film,
  Hourglass,
  ImagePlus,
  Loader2,
  Lock,
  Play,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  prepareMediaFile,
  uploadPreparedBlobToR2,
  type PreparedMediaFile,
} from "@/hooks/useMediaUpload";
import {
  enqueueUpload,
  getPendingUploads,
  removePendingUpload,
  type PendingUploadItem,
} from "@/lib/offline-queue";
import {
  type EventType,
  type MediaItem,
  type ProfileSummary,
} from "@/lib/events";
import { cn } from "@/lib/utils";
import { saveEventMediaAction } from "@/app/events/actions";
import type { CustomStickerItem } from "@/app/stickers/actions";
import { MediaViewerModal } from "./MediaViewerModal";
import { EventStoriesModal } from "./EventStoriesModal";

type PendingPreview = PendingUploadItem & { previewUrl: string };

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

function getSaoPauloDateKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

function parseDateKeyToUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function buildTripDayMeta(
  dayKey: string,
  eventDate: string,
  endDate: string | null
): { title: string; tag?: "Pré-viagem" | "Pós-viagem" } {
  const startKey = eventDate.slice(0, 10);
  const endKey =
    endDate && endDate.slice(0, 10) >= startKey
      ? endDate.slice(0, 10)
      : startKey;
  const [yyyy, mm, dd] = dayKey.split("-");

  if (dayKey >= startKey && dayKey <= endKey) {
    const dayNumber =
      Math.floor(
        (parseDateKeyToUtcMs(dayKey) - parseDateKeyToUtcMs(startKey)) /
          86_400_000
      ) + 1;
    return { title: `Dia ${dayNumber} · ${dd}/${mm}` };
  }

  if (dayKey < startKey) {
    return { title: `${dd}/${mm}/${yyyy}`, tag: "Pré-viagem" };
  }

  return { title: `${dd}/${mm}/${yyyy}`, tag: "Pós-viagem" };
}

export function MediaGallery({
  eventId,
  eventTitle,
  eventDateLabel,
  eventDate,
  endDate,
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
  eventDate: string;
  endDate: string | null;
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
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    phase: "preparing" | "uploading";
    current: number;
    total: number;
    percent: number;
  } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingItems, setPendingItems] = useState<PendingPreview[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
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

  const loadPendingFromDb = useCallback(async () => {
    try {
      const items = await getPendingUploads(eventId);
      setPendingItems((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
        return items.map((item) => ({
          ...item,
          previewUrl: URL.createObjectURL(item.blob),
        }));
      });
    } catch {
      // IndexedDB indisponível
    }
  }, [eventId]);

  const syncPendingQueue = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const queued = await getPendingUploads(eventId).catch(() => []);
    if (queued.length === 0) return;

    setIsSyncing(true);
    let syncedCount = 0;

    try {
      for (const item of queued) {
        try {
          const uploaded = await uploadPreparedBlobToR2(
            {
              blob: item.blob,
              fileName: item.fileName,
              fileType: item.fileType,
              mediaType: item.mediaType,
            },
            `events/${eventId}`
          );

          const res = await saveEventMediaAction(eventId, [
            { url: uploaded.publicUrl, type: uploaded.type },
          ]);

          if (!res.error) {
            await removePendingUpload(item.id);
            syncedCount++;
          }
        } catch {
          // Mantém na fila se ainda falhar
          break;
        }
      }

      if (syncedCount > 0) {
        toast.success(
          syncedCount === 1
            ? "1 mídia da fila foi sincronizada."
            : `${syncedCount} mídias da fila foram sincronizadas.`
        );
        await loadPendingFromDb();
        router.refresh();
      }
    } finally {
      setIsSyncing(false);
    }
  }, [eventId, loadPendingFromDb, router]);

  // Carrega fila pendente e escuta eventos online/offline
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    void loadPendingFromDb();

    const handleOnline = () => {
      setIsOnline(true);
      void syncPendingQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [loadPendingFromDb, syncPendingQueue]);

  const saveToOfflineQueue = async (items: PreparedMediaFile[]) => {
    for (const item of items) {
      await enqueueUpload({
        eventId,
        fileName: item.fileName,
        fileType: item.fileType,
        mediaType: item.mediaType,
        blob: item.blob,
      });
    }
    await loadPendingFromDb();
    toast.info(
      "Sem conexão. Mídia salva na fila e será enviada quando a internet voltar."
    );
  };

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    setIsUploading(true);
    setUploadProgress({
      phase: "preparing",
      current: 1,
      total: fileList.length,
      percent: 0,
    });
    try {
      const prepared: PreparedMediaFile[] = [];
      for (let i = 0; i < fileList.length; i++) {
        setUploadProgress({
          phase: "preparing",
          current: i + 1,
          total: fileList.length,
          percent: Math.round(((i + 1) / fileList.length) * 20),
        });
        const item = await prepareMediaFile(fileList[i]);
        if (item) prepared.push(item);
      }
      e.target.value = "";

      if (prepared.length === 0) return;

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await saveToOfflineQueue(prepared);
        return;
      }

      const uploadedList: Array<{ url: string; type: "image" | "video" }> = [];
      const failedOffline: PreparedMediaFile[] = [];

      for (let i = 0; i < prepared.length; i++) {
        const item = prepared[i];
        setUploadProgress({
          phase: "uploading",
          current: i + 1,
          total: prepared.length,
          percent: Math.round(20 + (i / prepared.length) * 80),
        });
        try {
          const uploaded = await uploadPreparedBlobToR2(
            item,
            `events/${eventId}`,
            (loaded, total) => {
              const fileFrac = total > 0 ? loaded / total : 1;
              const overall = 20 + ((i + fileFrac) / prepared.length) * 80;
              setUploadProgress({
                phase: "uploading",
                current: i + 1,
                total: prepared.length,
                percent: Math.min(100, Math.round(overall)),
              });
            }
          );
          uploadedList.push({ url: uploaded.publicUrl, type: uploaded.type });
        } catch {
          failedOffline.push(item);
        }
      }

      if (uploadedList.length > 0) {
        const res = await saveEventMediaAction(eventId, uploadedList);
        if (res.error) {
          toast.error(res.error);
        } else {
          toast.success(
            uploadedList.length === 1
              ? "Mídia adicionada ao álbum."
              : `${uploadedList.length} mídias adicionadas ao álbum.`
          );
          router.refresh();
        }
      }

      if (failedOffline.length > 0) {
        await saveToOfflineQueue(failedOffline);
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  const isTripGallery =
    !isLocked &&
    (eventType === "trip" ||
      Boolean(endDate && endDate.slice(0, 10) !== eventDate.slice(0, 10)));

  const groupedByDay = useMemo(() => {
    if (!isTripGallery) return null;
    const map = new Map<
      string,
      { title: string; tag?: "Pré-viagem" | "Pós-viagem"; items: MediaItem[] }
    >();
    for (const item of media) {
      const key = getSaoPauloDateKey(item.created_at);
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        const meta = buildTripDayMeta(key, eventDate, endDate);
        map.set(key, {
          title: meta.title,
          tag: meta.tag,
          items: [item],
        });
      }
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [isTripGallery, media, eventDate, endDate]);

  const orderedMedia = useMemo(
    () => (groupedByDay ? groupedByDay.flatMap(([, g]) => g.items) : media),
    [groupedByDay, media]
  );

  const renderGrid = (items: MediaItem[]) => (
    <div className="grid grid-cols-3 gap-1.5">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={isLocked}
          onClick={() => {
            if (isLocked) return;
            const idx = orderedMedia.findIndex((m) => m.id === item.id);
            if (idx >= 0) setActiveIndex(idx);
          }}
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
      {/* Botão de upload em lote + Assistir Rolê */}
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
          className="h-11 w-full rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 text-sm font-semibold text-zinc-50 hover:from-pink-600 hover:to-rose-600"
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              {uploadProgress
                ? uploadProgress.phase === "preparing"
                  ? `Preparando ${uploadProgress.current} de ${uploadProgress.total}...`
                  : `Enviando ${uploadProgress.current} de ${uploadProgress.total}...`
                : "Processando mídias..."}
            </>
          ) : (
            <>
              <ImagePlus className="mr-2 size-4" strokeWidth={1.75} />
              Subir fotos ou vídeos
            </>
          )}
        </Button>

        {isUploading && uploadProgress && (
          <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2.5">
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span>
                {uploadProgress.phase === "preparing"
                  ? `Preparando ${uploadProgress.current} de ${uploadProgress.total}...`
                  : `Enviando ${uploadProgress.current} de ${uploadProgress.total}...`}
              </span>
              <span className="font-mono text-pink-400">
                {uploadProgress.percent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-500 to-rose-500 transition-[width] duration-150"
                style={{ width: `${uploadProgress.percent}%` }}
              />
            </div>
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

      {/* Banner de Fila Offline (IndexedDB) */}
      {pendingItems.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CloudOff
                className="size-4 shrink-0 text-amber-300"
                strokeWidth={1.75}
              />
              <div>
                <p className="text-xs font-semibold text-amber-200">
                  {pendingItems.length}{" "}
                  {pendingItems.length === 1
                    ? "mídia aguardando conexão"
                    : "mídias aguardando conexão"}
                </p>
                <p className="text-[11px] text-amber-200/70">
                  Salvas localmente no dispositivo.
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              disabled={!isOnline || isSyncing}
              onClick={() => void syncPendingQueue()}
              className="h-8 shrink-0 rounded-xl bg-amber-500 px-2.5 text-[11px] font-semibold text-zinc-950 hover:bg-amber-400"
            >
              <RefreshCw
                className={cn("mr-1 size-3", isSyncing && "animate-spin")}
                strokeWidth={2}
              />
              Sincronizar agora
            </Button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {pendingItems.map((item) => (
              <div
                key={item.id}
                className="relative aspect-square overflow-hidden rounded-lg border border-amber-500/30 bg-zinc-900"
              >
                {item.mediaType === "video" ? (
                  <video
                    src={item.previewUrl}
                    muted
                    playsInline
                    className="size-full object-cover opacity-75"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.previewUrl}
                    alt={item.fileName}
                    className="size-full object-cover opacity-75"
                  />
                )}
                <span className="absolute inset-x-1 bottom-1 rounded bg-zinc-950/85 px-1 py-0.5 text-center text-[9px] font-semibold text-amber-300">
                  Pendente
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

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
            <div key={dayKey} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Calendar
                    className="size-4 shrink-0 text-pink-400"
                    strokeWidth={1.75}
                  />
                  <h3 className="truncate text-sm font-semibold text-zinc-100">
                    {group.title}
                  </h3>
                  {group.tag && (
                    <span className="shrink-0 rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                      {group.tag}
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-xs text-zinc-400">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "mídia" : "mídias"}
                </span>
              </div>
              {renderGrid(group.items)}
            </div>
          ))}
        </div>
      ) : (
        renderGrid(media)
      )}

      {activeIndex !== null && orderedMedia[activeIndex] && (
        <MediaViewerModal
          mediaList={orderedMedia}
          activeIndex={activeIndex}
          onChangeIndex={setActiveIndex}
          eventId={eventId}
          currentUserId={currentUserId}
          currentUserProfile={currentUserProfile}
          initialStickers={stickers}
          onClose={() => {
            setActiveIndex(null);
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
