"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2, Plus, Sticker, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMediaUpload } from "@/hooks/useMediaUpload";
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
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { uploadFile, isUploading } = useMediaUpload();
  const [isPending, startTransition] = useTransition();

  const reset = () => {
    setName("");
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      toast.error("Selecione uma imagem para a figurinha.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !name.trim()) {
      toast.error("Escolha uma imagem e digite um nome curto.");
      return;
    }

    startTransition(async () => {
      const uploaded = await uploadFile(file, "stickers");
      if (!uploaded) return;

      const res = await createStickerAction({
        name: name.trim(),
        url: uploaded.publicUrl,
      });

      if (res.error || !res.sticker) {
        toast.error(res.error ?? "Erro ao criar figurinha.");
        return;
      }

      toast.success("Figurinha adicionada ao pack do grupo.");
      onStickerCreated?.(res.sticker);
      reset();
      setOpen(false);
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Criar nova figurinha"
        title="Nova figurinha do grupo"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/80 text-zinc-400 transition-colors hover:border-violet-500/60 hover:text-violet-300"
      >
        <Plus className="size-4" strokeWidth={2} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                  <Sticker className="size-4" strokeWidth={1.75} />
                </div>
                <h2 className="text-base font-semibold text-zinc-50">
                  Nova Figurinha
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  reset();
                  setOpen(false);
                }}
                aria-label="Fechar"
                className="flex size-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-32 w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-zinc-700 bg-zinc-950 text-zinc-400 transition-colors hover:border-violet-500/50 hover:text-zinc-200"
              >
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Prévia da figurinha"
                    className="size-24 rounded-xl object-contain"
                  />
                ) : (
                  <>
                    <ImagePlus className="size-6" strokeWidth={1.75} />
                    <span className="text-xs font-medium">
                      Escolher imagem
                    </span>
                  </>
                )}
              </button>

              <div className="space-y-1.5">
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
                  placeholder="Ex: Chocado, Rindo, Lendário"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <Button
                type="submit"
                disabled={isUploading || isPending || !file || !name.trim()}
                className="h-11 w-full rounded-xl bg-violet-500 text-sm font-semibold text-zinc-50 hover:bg-violet-600"
              >
                {isUploading || isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Salvando figurinha...
                  </>
                ) : (
                  "Salvar Figurinha"
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
