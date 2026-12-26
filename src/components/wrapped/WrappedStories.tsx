"use client";

import { useMemo, useState } from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  EyeOff,
  Flag,
  Plane,
  Play,
  Quote,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WrappedStats } from "@/lib/wrapped";
import { cn } from "@/lib/utils";

type SlideItem = {
  id: string;
  gradient: string;
  content: React.ReactNode;
};

export function WrappedStories({ stats }: { stats: WrappedStats }) {
  const [open, setOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [videoMuted, setVideoMuted] = useState(true);

  const hasAnyData =
    stats.summary.totalRoles > 0 ||
    stats.summary.totalTrips > 0 ||
    stats.summary.totalQuotes > 0;

  const slides = useMemo<SlideItem[]>(() => {
    const list: SlideItem[] = [];

    // Slide 1: Capa + Resumo Geral Separado
    list.push({
      id: "summary",
      gradient: "from-pink-950 via-zinc-950 to-indigo-950",
      content: (
        <div className="flex flex-col items-center text-center">
          <div className="flex size-16 items-center justify-center rounded-3xl bg-pink-500/20 text-pink-300 ring-1 ring-pink-400/30">
            <Compass className="size-8" strokeWidth={1.75} />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-pink-300">
            Retrospectiva Role
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-zinc-50">
            {stats.periodLabel}
          </h2>

          <div className="mt-8 grid w-full grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-3xl font-extrabold text-pink-300">
                {stats.summary.totalRoles}
              </p>
              <p className="mt-1 text-xs font-medium text-zinc-300">Rolês</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-3xl font-extrabold text-sky-300">
                {stats.summary.totalTrips}
              </p>
              <p className="mt-1 text-xs font-medium text-zinc-300">
                Viagens ({stats.summary.totalTripDays}d)
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-2xl font-extrabold text-zinc-100">
                {stats.summary.totalPhotos + stats.summary.totalVideos}
              </p>
              <p className="mt-1 text-xs font-medium text-zinc-400">
                {stats.summary.totalPhotos} fotos · {stats.summary.totalVideos}{" "}
                vídeos
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-2xl font-extrabold text-zinc-100">
                {stats.summary.totalQuotes}
              </p>
              <p className="mt-1 text-xs font-medium text-zinc-400">Pérolas</p>
            </div>
          </div>
        </div>
      ),
    });

    // Slide 2: Destaque de Viagens (se houver)
    if (stats.tripsHighlight) {
      list.push({
        id: "trips",
        gradient: "from-sky-950 via-zinc-950 to-cyan-950",
        content: (
          <div className="flex flex-col items-center text-center">
            <div className="flex size-16 items-center justify-center rounded-3xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30">
              <Plane className="size-8" strokeWidth={1.75} />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">
              Destaque de Viagens
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-zinc-50">
              {stats.summary.totalTripDays}{" "}
              {stats.summary.totalTripDays === 1
                ? "dia na estrada"
                : "dias na estrada"}
            </h2>
            {stats.tripsHighlight.destinations.length > 0 && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {stats.tripsHighlight.destinations.map((dest) => (
                  <span
                    key={dest}
                    className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200"
                  >
                    {dest}
                  </span>
                ))}
              </div>
            )}
            {stats.tripsHighlight.topTrip && (
              <div className="mt-6 w-full rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                  Viagem mais registrada
                </p>
                <p className="mt-1 text-lg font-bold text-zinc-50">
                  {stats.tripsHighlight.topTrip.title}
                </p>
                <p className="mt-0.5 text-xs text-sky-300">
                  {stats.tripsHighlight.topTrip.mediaCount} mídias salvas
                </p>
              </div>
            )}
          </div>
        ),
      });
    }

    // Slide 3: O Baladeiro & O Furão
    if (stats.baladeiro || stats.furao) {
      list.push({
        id: "attendance",
        gradient: "from-amber-950/90 via-zinc-950 to-rose-950/90",
        content: (
          <div className="flex w-full flex-col items-center gap-5 text-center">
            {stats.baladeiro && (
              <div className="w-full rounded-2xl border border-amber-400/25 bg-amber-500/10 p-5">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
                  <Crown className="size-6" strokeWidth={1.75} />
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-amber-300">
                  O Baladeiro
                </p>
                <p className="mt-1 text-2xl font-extrabold text-zinc-50">
                  {stats.baladeiro.name}
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  {stats.baladeiro.attendedCount}{" "}
                  {stats.baladeiro.attendedCount === 1
                    ? "presença confirmada"
                    : "presenças confirmadas"}
                </p>
              </div>
            )}

            {stats.furao && (
              <div className="w-full rounded-2xl border border-rose-400/25 bg-rose-500/10 p-5">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                  <Flag className="size-6" strokeWidth={1.75} />
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-rose-300">
                  O Furão
                </p>
                <p className="mt-1 text-2xl font-extrabold text-zinc-50">
                  {stats.furao.name}
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  {stats.furao.flakedCount > 0
                    ? `${stats.furao.flakedCount} furos registrados · `
                    : ""}
                  {stats.furao.attendanceRate}% de presença
                </p>
              </div>
            )}
          </div>
        ),
      });
    }

    // Slide 4: A Panelinha
    if (stats.panelinha) {
      list.push({
        id: "panelinha",
        gradient: "from-fuchsia-950 via-zinc-950 to-pink-950",
        content: (
          <div className="flex flex-col items-center text-center">
            <div className="flex size-16 items-center justify-center rounded-3xl bg-fuchsia-500/20 text-fuchsia-300 ring-1 ring-fuchsia-400/30">
              <Users className="size-8" strokeWidth={1.75} />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-300">
              A Panelinha
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-zinc-50">
              {stats.panelinha.memberA} &amp; {stats.panelinha.memberB}
            </h2>
            <p className="mt-4 text-5xl font-black text-fuchsia-300">
              {stats.panelinha.compatibility}%
            </p>
            <p className="mt-2 text-xs text-zinc-300">
              de compatibilidade · {stats.panelinha.togetherCount} rolês juntos
            </p>
          </div>
        ),
      });
    }

    // Slide 5: Rolês Clandestinos
    if (stats.clandestine.length > 0) {
      list.push({
        id: "clandestine",
        gradient: "from-zinc-900 via-zinc-950 to-red-950/80",
        content: (
          <div className="flex w-full flex-col items-center text-center">
            <div className="flex size-16 items-center justify-center rounded-3xl bg-red-500/20 text-red-300 ring-1 ring-red-400/30">
              <EyeOff className="size-8" strokeWidth={1.75} />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
              Rolês Clandestinos
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-50">
              O algoritmo viu tudo
            </h2>
            <div className="mt-6 w-full space-y-3">
              {stats.clandestine.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-medium text-zinc-200"
                >
                  {item.sentence}
                </div>
              ))}
            </div>
          </div>
        ),
      });
    }

    // Slide 6: O Paparazzi & Convidado VIP
    if (stats.paparazzi || stats.vipGuest) {
      list.push({
        id: "paparazzi",
        gradient: "from-emerald-950 via-zinc-950 to-teal-950",
        content: (
          <div className="flex w-full flex-col items-center gap-5 text-center">
            {stats.paparazzi && (
              <div className="w-full rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-5">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                  <Camera className="size-6" strokeWidth={1.75} />
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-emerald-300">
                  O Paparazzi
                </p>
                <p className="mt-1 text-2xl font-extrabold text-zinc-50">
                  {stats.paparazzi.name}
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  {stats.paparazzi.mediaCount} mídias enviadas
                </p>
              </div>
            )}

            {stats.vipGuest && (
              <div className="w-full rounded-2xl border border-teal-400/25 bg-teal-500/10 p-5">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-teal-500/20 text-teal-300">
                  <Trophy className="size-6" strokeWidth={1.75} />
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-teal-300">
                  Convidado VIP
                </p>
                <p className="mt-1 text-2xl font-extrabold text-zinc-50">
                  {stats.vipGuest.name}
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  Presente em {stats.vipGuest.appearances}{" "}
                  {stats.vipGuest.appearances === 1 ? "rolê" : "rolês"}
                </p>
              </div>
            )}
          </div>
        ),
      });
    }

    // Slide 7: A Foto do Período
    if (stats.photoOfPeriod) {
      list.push({
        id: "photo",
        gradient: "from-pink-950 via-zinc-950 to-fuchsia-950",
        content: (
          <div className="flex w-full flex-col items-center text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-pink-500/20 text-pink-300">
              <Trophy className="size-6" strokeWidth={1.75} />
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-pink-300">
              A Mídia do Período
            </p>
            <div className="relative mt-4 flex w-full items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black/40">
              {stats.photoOfPeriod.type === "video" ? (
                <>
                  <video
                    src={stats.photoOfPeriod.url}
                    muted={videoMuted}
                    autoPlay
                    loop
                    playsInline
                    className="max-h-[58dvh] w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setVideoMuted((m) => !m);
                    }}
                    aria-label={videoMuted ? "Ativar som" : "Silenciar vídeo"}
                    className="absolute right-2.5 bottom-2.5 z-30 flex size-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
                  >
                    {videoMuted ? (
                      <VolumeX className="size-4" strokeWidth={2} />
                    ) : (
                      <Volume2 className="size-4" strokeWidth={2} />
                    )}
                  </button>
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={stats.photoOfPeriod.url}
                  alt={stats.photoOfPeriod.eventTitle}
                  className="max-h-[58dvh] w-full object-contain"
                />
              )}
            </div>
            <p className="mt-3 text-base font-bold text-zinc-50">
              {stats.photoOfPeriod.eventTitle}
            </p>
            <p className="text-xs text-zinc-400">
              Por {stats.photoOfPeriod.uploaderName} ·{" "}
              {stats.photoOfPeriod.interactionCount} interações
            </p>
          </div>
        ),
      });
    }

    // Slide 8 (Anual): Top 3 Pérolas + Gráfico SVG mês a mês
    if (stats.annualExtras) {
      const maxVal = Math.max(
        1,
        ...stats.annualExtras.monthlyTimeline.map((m) => m.roles + m.trips)
      );

      list.push({
        id: "annual",
        gradient: "from-indigo-950 via-zinc-950 to-pink-950",
        content: (
          <div className="flex w-full flex-col items-center text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
              <Quote className="size-6" strokeWidth={1.75} />
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">
              Linha do Tempo &amp; Pérolas
            </p>

            {/* Gráfico SVG minimalista mês a mês */}
            <div className="mt-4 w-full rounded-2xl border border-white/10 bg-white/5 p-3">
              <svg
                viewBox="0 0 360 110"
                className="h-28 w-full"
                role="img"
                aria-label="Gráfico mensal de rolês e viagens"
              >
                {stats.annualExtras.monthlyTimeline.map((item, idx) => {
                  const x = idx * 30 + 8;
                  const total = item.roles + item.trips;
                  const totalH = (total / maxVal) * 72;
                  const tripH = (item.trips / maxVal) * 72;
                  const roleH = Math.max(0, totalH - tripH);

                  return (
                    <g key={item.month}>
                      <rect
                        x={x}
                        y={82 - roleH - tripH}
                        width={14}
                        height={tripH}
                        rx={3}
                        fill="#38bdf8"
                      />
                      <rect
                        x={x}
                        y={82 - roleH}
                        width={14}
                        height={roleH}
                        rx={3}
                        fill="#ec4899"
                      />
                      <text
                        x={x + 7}
                        y={100}
                        textAnchor="middle"
                        fontSize="8"
                        fill="#a1a1aa"
                      >
                        {item.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="mt-1 flex items-center justify-center gap-4 text-[10px] text-zinc-400">
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-pink-500" />
                  Rolês
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-sky-400" />
                  Viagens
                </span>
              </div>
            </div>

            {stats.annualExtras.topQuotes.length > 0 && (
              <div className="mt-4 w-full space-y-2 text-left">
                {stats.annualExtras.topQuotes.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                  >
                    <p className="text-xs font-semibold text-zinc-100">
                      &ldquo;{q.content}&rdquo;
                    </p>
                    <p className="mt-0.5 text-[10px] text-zinc-400">
                      — {q.authorName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ),
      });
    }

    return list;
  }, [stats, videoMuted]);

  const goNext = () => {
    if (currentIndex < slides.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setOpen(false);
      setCurrentIndex(0);
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  };

  return (
    <>
      {/* Card de resumo + CTA para abrir Stories */}
      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-gradient-to-br from-pink-950/40 via-zinc-900/90 to-zinc-900/80 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-pink-400">
              {stats.periodLabel}
            </p>
            <h2 className="mt-1 text-lg font-bold text-zinc-50">
              Resumo da Retrospectiva
            </h2>
          </div>
          <div className="flex size-10 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-400">
            <Sparkles className="size-5" strokeWidth={1.75} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <p className="text-2xl font-extrabold text-pink-400">
              {stats.summary.totalRoles}
            </p>
            <p className="text-xs text-zinc-400">Rolês</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <p className="text-2xl font-extrabold text-sky-400">
              {stats.summary.totalTrips}
            </p>
            <p className="text-xs text-zinc-400">
              Viagens ({stats.summary.totalTripDays} dias)
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <p className="text-2xl font-extrabold text-zinc-100">
              {stats.summary.totalPhotos + stats.summary.totalVideos}
            </p>
            <p className="text-xs text-zinc-400">Mídias</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <p className="text-2xl font-extrabold text-zinc-100">
              {stats.summary.totalQuotes}
            </p>
            <p className="text-xs text-zinc-400">Pérolas</p>
          </div>
        </div>

        {hasAnyData ? (
          <Button
            type="button"
            onClick={() => {
              setCurrentIndex(0);
              setOpen(true);
            }}
            className="h-12 w-full rounded-2xl bg-pink-500 text-sm font-semibold text-zinc-50 hover:bg-pink-600"
          >
            <Play className="mr-2 size-4 fill-current" />
            Assistir Stories ({slides.length} slides)
          </Button>
        ) : (
          <p className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/50 px-4 py-3 text-center text-xs text-zinc-400">
            Nenhum rolê, viagem ou pérola registrado neste período ainda.
          </p>
        )}
      </div>

      {/* Player interativo estilo Stories em tela cheia */}
      {open && slides[currentIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          className={cn(
            "fixed inset-0 z-50 flex flex-col bg-gradient-to-b",
            slides[currentIndex].gradient
          )}
        >
          {/* Barras de progresso + Fechar */}
          <div className="mx-auto w-full max-w-md px-4 pt-4">
            <div className="flex gap-1.5">
              {slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"
                >
                  <div
                    className={cn(
                      "h-full rounded-full bg-white transition-all duration-300",
                      idx <= currentIndex ? "w-full" : "w-0"
                    )}
                  />
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-white/70">
                {stats.periodLabel}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar retrospectiva"
                className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* Área principal com toque nas laterais */}
          <div className="relative mx-auto flex w-full max-w-md flex-1 items-center justify-center px-6 py-6">
            <button
              type="button"
              aria-label="Slide anterior"
              onClick={goPrev}
              className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer"
            />
            <button
              type="button"
              aria-label="Próximo slide"
              onClick={goNext}
              className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-pointer"
            />

            <div className="pointer-events-none relative z-20 w-full">
              {slides[currentIndex].content}
            </div>
          </div>

          {/* Rodapé de navegação */}
          <div className="mx-auto flex w-full max-w-md items-center justify-between px-6 pb-6 text-xs text-white/60">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentIndex === 0}
              className="flex items-center gap-1 disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
              Anterior
            </button>
            <span>
              {currentIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              className="flex items-center gap-1"
            >
              {currentIndex === slides.length - 1 ? "Concluir" : "Próximo"}
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
