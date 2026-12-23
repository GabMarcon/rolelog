"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Cropper, { type Area } from "react-easy-crop";
import {
  ArrowLeft,
  Circle,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Square,
  Sticker,
  X,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { uploadPreparedBlobToR2 } from "@/hooks/useMediaUpload";
import {
  cropImageToBlob,
  renderFinalSticker,
  type CropAreaPixels,
  type StickerMode,
} from "@/lib/sticker-canvas";
import { cn } from "@/lib/utils";
import {
  createStickerAction,
  type CustomStickerItem,
} from "@/app/stickers/actions";

export function StickerManagerDialog({
  onStickerCreated,
}: {
  onStickerCreated?: (sticker: CustomStickerItem) => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"crop" | "preview">("crop");

  // Etapa 1 — Imagem e Enquadramento
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] =
    useState<CropAreaPixels | null>(null);

  // Processamento IA
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [aiStatusText, setAiStatusText] = useState("");
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);
  const [cutoutBlob, setCutoutBlob] = useState<Blob | null>(null);

  // Etapa 2 — Ajuste e Nome
  const [mode, setMode] = useState<StickerMode>("cutout");
  const [whiteBorder, setWhiteBorder] = useState(true);
  const [finalBlob, setFinalBlob] = useState<Blob | null>(null);
  const [finalPreviewUrl, setFinalPreviewUrl] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isPending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resetAll = useCallback(() => {
    setStep("crop");
    if (imageSrc) URL.revokeObjectURL(imageSrc);
    if (finalPreviewUrl) URL.revokeObjectURL(finalPreviewUrl);
    setImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setIsRemovingBg(false);
    setAiStatusText("");
    setCroppedBlob(null);
    setCutoutBlob(null);
    setMode("cutout");
    setWhiteBorder(true);
    setFinalBlob(null);
    setFinalPreviewUrl(null);
    setName("");
  }, [imageSrc, finalPreviewUrl]);

  const onCropComplete = useCallback(
    (_croppedArea: Area, pixels: Area) => {
      setCroppedAreaPixels({
        x: pixels.x,
        y: pixels.y,
        width: pixels.width,
        height: pixels.height,
      });
    },
    []
  );

  // Re-renderiza a prévia final sempre que mode / whiteBorder / blobs mudarem na Etapa 2
  useEffect(() => {
    if (step !== "preview") return;
    const source = mode === "cutout" && cutoutBlob ? cutoutBlob : croppedBlob;
    if (!source) return;

    let cancelled = false;
    renderFinalSticker({
      sourceBlob: source,
      mode,
      whiteBorder,
      size: 512,
    })
      .then((blob) => {
        if (cancelled) return;
        setFinalBlob(blob);
        setFinalPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      })
      .catch(() => {
        if (!cancelled) toast.error("Erro ao gerar prévia da figurinha.");
      });

    return () => {
      cancelled = true;
    };
  }, [step, mode, whiteBorder, cutoutBlob, croppedBlob]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      toast.error("Selecione uma imagem para a figurinha.");
      return;
    }
    if (imageSrc) URL.revokeObjectURL(imageSrc);
    setImageSrc(URL.createObjectURL(selected));
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCutoutBlob(null);
    setCroppedBlob(null);
    setStep("crop");
    e.target.value = "";
  };

  const handleRunAiCutout = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    setIsRemovingBg(true);
    setAiStatusText("Preparando recorte inteligente...");

    try {
      const cropped = await cropImageToBlob(imageSrc, croppedAreaPixels, 512);
      setCroppedBlob(cropped);

      const { removeBackground } = await import("@imgly/background-removal");

      const resultBlob = await removeBackground(cropped, {
        model: "isnet_quint8",
        output: { format: "image/png" },
        progress: (key: string, current: number, total: number) => {
          if (key.includes("fetch")) {
            const pct = total > 0 ? Math.round((current / total) * 100) : 0;
            setAiStatusText(
              pct > 0
                ? `Preparando recorte inteligente (${pct}%)...`
                : "Preparando recorte inteligente..."
            );
          } else {
            setAiStatusText("Removendo fundo...");
          }
        },
      });

      setCutoutBlob(resultBlob);
      setMode("cutout");
      setStep("preview");
    } catch (err) {
      console.error("[StickerManagerDialog] erro no recorte IA:", err);
      toast.info(
        "Não foi possível remover o fundo automaticamente. Aplicado recorte circular."
      );
      try {
        const cropped =
          croppedBlob ??
          (await cropImageToBlob(imageSrc, croppedAreaPixels, 512));
        setCroppedBlob(cropped);
        setCutoutBlob(null);
        setMode("circle");
        setStep("preview");
      } catch {
        toast.error("Erro ao processar a imagem.");
      }
    } finally {
      setIsRemovingBg(false);
      setAiStatusText("");
    }
  };

  const handleSkipCutout = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    try {
      const cropped = await cropImageToBlob(imageSrc, croppedAreaPixels, 512);
      setCroppedBlob(cropped);
      setCutoutBlob(null);
      setMode("circle");
      setStep("preview");
    } catch {
      toast.error("Erro ao recortar a imagem.");
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalBlob || !name.trim()) {
      toast.error("Digite um nome curto para a figurinha.");
      return;
    }

    setIsSaving(true);
    startTransition(async () => {
      try {
        const safeSlug =
          name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "sticker";

        const uploaded = await uploadPreparedBlobToR2(
          {
            blob: finalBlob,
            fileName: `${safeSlug}.webp`,
            fileType: "image/webp",
            mediaType: "image",
          },
          "stickers"
        );

        const res = await createStickerAction({
          name: name.trim(),
          url: uploaded.publicUrl,
        });

        if (res.error || !res.sticker) {
          toast.error(res.error ?? "Erro ao salvar figurinha.");
          return;
        }

        toast.success("Figurinha adicionada ao pack do grupo!");
        onStickerCreated?.(res.sticker);
        resetAll();
        setOpen(false);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Erro ao enviar figurinha.";
        toast.error(msg);
      } finally {
        setIsSaving(false);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Criar nova figurinha"
        title="Nova figurinha do grupo"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/80 text-zinc-400 transition-colors hover:border-pink-500/60 hover:text-pink-300"
      >
        <Plus className="size-4" strokeWidth={2} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-zinc-950/90 p-3 backdrop-blur-sm sm:items-center"
        >
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            {/* Cabeçalho */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
                  <Sticker className="size-4" strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-zinc-50">
                    Criador de Figurinhas
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    {step === "crop"
                      ? "1/2 · Escolher e enquadrar"
                      : "2/2 · Ajustar e nomear"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetAll();
                  setOpen(false);
                }}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* ETAPA 1 — Escolher e Enquadrar */}
            {step === "crop" && (
              <div className="mt-4 space-y-3.5">
                {!imageSrc ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-52 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-700 bg-zinc-950 text-zinc-400 transition-colors hover:border-pink-500/50 hover:text-zinc-200"
                  >
                    <ImagePlus className="size-7" strokeWidth={1.75} />
                    <span className="text-xs font-semibold">
                      Escolher foto da galeria
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      Recorte automático de fundo 100% grátis
                    </span>
                  </button>
                ) : (
                  <>
                    <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-zinc-800 bg-black">
                      <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        aspect={1}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={onCropComplete}
                      />

                      {isRemovingBg && (
                        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 bg-zinc-950/85 px-4 text-center backdrop-blur-sm">
                          <Loader2 className="size-7 animate-spin text-pink-400" />
                          <p className="text-xs font-semibold text-zinc-100">
                            {aiStatusText || "Removendo fundo..."}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Slider de zoom */}
                    <div className="flex items-center gap-2.5 px-1">
                      <ZoomIn
                        className="size-4 shrink-0 text-zinc-400"
                        strokeWidth={1.75}
                      />
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.05}
                        value={zoom}
                        disabled={isRemovingBg}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        aria-label="Zoom do recorte"
                        className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-zinc-800 accent-pink-500"
                      />
                      <button
                        type="button"
                        disabled={isRemovingBg}
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-medium text-zinc-400 hover:text-zinc-200"
                      >
                        Trocar
                      </button>
                    </div>

                    <div className="space-y-2">
                      <Button
                        type="button"
                        disabled={isRemovingBg || !croppedAreaPixels}
                        onClick={handleRunAiCutout}
                        className="h-11 w-full rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-xs font-semibold text-zinc-50 hover:from-pink-600 hover:to-rose-600"
                      >
                        {isRemovingBg ? (
                          <>
                            <Loader2 className="mr-2 size-4 animate-spin" />
                            Processando...
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-1.5 size-4" strokeWidth={2} />
                            Recortar fundo (IA)
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        disabled={isRemovingBg || !croppedAreaPixels}
                        onClick={handleSkipCutout}
                        className="h-9 w-full rounded-xl text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                      >
                        Pular recorte (usar circular)
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ETAPA 2 — Ajustar & Nomear */}
            {step === "preview" && (
              <form onSubmit={handleSave} className="mt-4 space-y-3.5">
                {/* Prévia sobre fundo quadriculado escuro */}
                <div
                  className="flex h-48 w-full items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 p-3"
                  style={{
                    backgroundColor: "#121215",
                    backgroundImage:
                      "linear-gradient(45deg, #1d1d22 25%, transparent 25%), linear-gradient(-45deg, #1d1d22 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1d1d22 75%), linear-gradient(-45deg, transparent 75%, #1d1d22 75%)",
                    backgroundSize: "16px 16px",
                    backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                  }}
                >
                  {finalPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={finalPreviewUrl}
                      alt="Prévia da figurinha"
                      className="size-40 object-contain drop-shadow-lg"
                    />
                  ) : (
                    <Loader2 className="size-6 animate-spin text-pink-400" />
                  )}
                </div>

                {/* Seletor de formato */}
                <div
                  className={cn(
                    "grid gap-1.5",
                    cutoutBlob ? "grid-cols-3" : "grid-cols-2"
                  )}
                >
                  {cutoutBlob && (
                    <button
                      type="button"
                      onClick={() => setMode("cutout")}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition-colors",
                        mode === "cutout"
                          ? "border-pink-500 bg-pink-500/15 text-pink-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400"
                      )}
                    >
                      <Sparkles className="size-3" strokeWidth={2} />
                      Sem fundo
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setMode("circle")}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition-colors",
                      mode === "circle"
                        ? "border-pink-500 bg-pink-500/15 text-pink-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400"
                    )}
                  >
                    <Circle className="size-3" strokeWidth={2} />
                    Circular
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("square")}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition-colors",
                      mode === "square"
                        ? "border-pink-500 bg-pink-500/15 text-pink-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400"
                    )}
                  >
                    <Square className="size-3" strokeWidth={2} />
                    Quadrado
                  </button>
                </div>

                {/* Switch Borda branca */}
                <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5">
                  <span className="text-xs font-medium text-zinc-200">
                    Borda branca estilo figurinha
                  </span>
                  <Switch
                    checked={whiteBorder}
                    onCheckedChange={setWhiteBorder}
                    aria-label="Ativar borda branca"
                  />
                </div>

                {/* Nome curto */}
                <div className="space-y-1">
                  <label
                    htmlFor="sticker-name"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Nome curto
                  </label>
                  <Input
                    id="sticker-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={24}
                    placeholder="Ex: Chocado, Lendário"
                    className="rounded-xl border-zinc-800 bg-zinc-950 text-base text-zinc-50 placeholder:text-zinc-500"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSaving || isPending}
                    onClick={() => setStep("crop")}
                    className="rounded-xl border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-300"
                  >
                    <ArrowLeft className="mr-1 size-3.5" strokeWidth={2} />
                    Voltar
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      isSaving || isPending || !finalBlob || !name.trim()
                    }
                    className="h-10 flex-1 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-xs font-semibold text-zinc-50 hover:from-pink-600 hover:to-rose-600"
                  >
                    {isSaving || isPending ? (
                      <>
                        <Loader2 className="mr-1.5 size-4 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      "Salvar Figurinha"
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
