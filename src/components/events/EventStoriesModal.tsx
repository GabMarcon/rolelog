"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, Music, Volume2, VolumeX, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials, type MediaItem } from "@/lib/events";

const IMAGE_DURATION_MS = 5000;

export function EventStoriesModal({
  eventTitle,
  eventDateLabel,
  soundtrackUrl,
  media,
  onClose,
}: {
  eventTitle: string;
  eventDateLabel: string;
  soundtrackUrl: string | null;
  media: MediaItem[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0); // 0..100 for current slide
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  const current = media[index];

  const goNext = useCallback(() => {
    if (index < media.length - 1) {
      elapsedRef.current = 0;
      lastTickRef.current = null;
      setProgress(0);
      setIndex((i) => i + 1);
    } else {
      onClose();
    }
  }, [index, media.length, onClose]);

  const goPrev = useCallback(() => {
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(0);
    if (index > 0) {
      setIndex((i) => i - 1);
    }
  }, [index]);

  // Auto-progresso para imagens (5 segundos)
  useEffect(() => {
    if (!current || current.type !== "image") return;

    let rafId = 0;
    const tick = (now: number) => {
      if (!paused) {
        if (lastTickRef.current !== null) {
          elapsedRef.current += now - lastTickRef.current;
        }
        lastTickRef.current = now;
        const pct = Math.min(100, (elapsedRef.current / IMAGE_DURATION_MS) * 100);
        setProgress(pct);
        if (elapsedRef.current >= IMAGE_DURATION_MS) {
          goNext();
          return;
        }
      } else {
        lastTickRef.current = null;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [current, paused, goNext]);

  // Pausar/retomar vídeo ao segurar pressionado
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !current || current.type !== "video") return;
    if (paused) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [paused, current]);

  if (!current) return null;

  const uploaderName =
    current.profile?.nickname || current.profile?.name || "Membro";
  const reactionCount = current.interactions.filter(
    (i) => i.type === "reaction"
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col bg-black select-none"
    >
      {/* Topo: barras de progresso + cabeçalho */}
      <div className="relative z-30 mx-auto w-full max-w-md bg-gradient-to-b from-black/80 via-black/40 to-transparent px-3 pt-3 pb-6">
        <div className="flex gap-1">
          {media.map((item, i) => {
            const width =
              i < index ? 100 : i === index ? progress : 0;
            return (
              <div
                key={item.id}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
              >
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-75"
                  style={{ width: `${width}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="size-8 border border-white/20">
              {current.profile?.avatar_url && (
                <AvatarImage
                  src={current.profile.avatar_url}
                  alt={uploaderName}
                  className="object-cover"
                />
              )}
              <AvatarFallback className="bg-zinc-800 text-xs font-bold text-zinc-200">
                {getInitials(uploaderName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {uploaderName}
              </p>
              <p className="truncate text-[11px] text-white/70">
                {eventTitle} · {eventDateLabel}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {current.type === "video" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMuted((m) => !m);
                }}
                aria-label={muted ? "Ativar som" : "Silenciar"}
                className="flex size-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
              >
                {muted ? (
                  <VolumeX className="size-4" strokeWidth={2} />
                ) : (
                  <Volume2 className="size-4" strokeWidth={2} />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Fechar Stories"
              className="flex size-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
            >
              <X className="size-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {soundtrackUrl && (
          <div className="mt-2.5">
            <a
              href={soundtrackUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] font-medium text-pink-300 backdrop-blur-sm hover:bg-black/70"
            >
              <Music className="size-3" strokeWidth={2} />
              Trilha sonora do rolê
            </a>
          </div>
        )}
      </div>

      {/* Área de mídia + áreas de toque (1/3 esq = voltar, 2/3 dir = avançar, segurar = pausar) */}
      <div
        className="relative mx-auto flex w-full max-w-md flex-1 items-center justify-center overflow-hidden"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerCancel={() => setPaused(false)}
      >
        {current.type === "video" ? (
          <video
            key={current.id}
            ref={videoRef}
            src={current.url}
            autoPlay
            playsInline
            muted={muted}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration > 0) {
                setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
              }
            }}
            onEnded={goNext}
            className="max-h-full w-full object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={current.id}
            src={current.url}
            alt={current.caption ?? eventTitle}
            className="max-h-full w-full object-contain"
          />
        )}

        {/* Zonas de clique */}
        <button
          type="button"
          aria-label="Mídia anterior"
          onClick={goPrev}
          className="absolute inset-y-0 left-0 z-20 w-1/3 cursor-pointer"
        />
        <button
          type="button"
          aria-label="Próxima mídia"
          onClick={goNext}
          className="absolute inset-y-0 right-0 z-20 w-2/3 cursor-pointer"
        />
      </div>

      {/* Rodapé: legenda + contador de reações */}
      <div className="relative z-30 mx-auto flex w-full max-w-md items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pt-6 pb-5">
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-white/90">
          {current.caption ?? ""}
        </p>

        {reactionCount > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            <Heart className="size-3.5 text-pink-400" strokeWidth={2} />
            {reactionCount}
          </span>
        )}
      </div>
    </div>
  );
}
