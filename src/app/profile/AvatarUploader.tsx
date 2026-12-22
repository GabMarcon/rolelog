"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { getInitials } from "@/lib/events";
import { updateAvatarAction } from "./actions";

export function AvatarUploader({
  currentAvatarUrl,
  displayName,
}: {
  currentAvatarUrl: string | null;
  displayName: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { uploadFile, isUploading } = useMediaUpload();
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentAvatarUrl);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem.");
      e.target.value = "";
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);

    const uploaded = await uploadFile(file, "avatars");
    e.target.value = "";

    if (!uploaded) {
      setPreviewUrl(currentAvatarUrl);
      URL.revokeObjectURL(localPreview);
      return;
    }

    const res = await updateAvatarAction(uploaded.publicUrl);
    URL.revokeObjectURL(localPreview);

    if (res.error) {
      setPreviewUrl(currentAvatarUrl);
      toast.error(res.error);
      return;
    }

    setPreviewUrl(uploaded.publicUrl);
    toast.success("Foto de perfil atualizada.");
    router.refresh();
  };

  return (
    <div className="relative shrink-0">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        type="button"
        disabled={isUploading}
        onClick={() => inputRef.current?.click()}
        aria-label="Alterar foto de perfil"
        className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
      >
        <Avatar className="size-16 border border-zinc-800 bg-zinc-950">
          {previewUrl && (
            <AvatarImage
              src={previewUrl}
              alt={displayName}
              className="object-cover"
            />
          )}
          <AvatarFallback className="bg-violet-500/15 text-base font-bold text-violet-300">
            {getInitials(displayName) || (
              <User className="size-5" strokeWidth={1.75} />
            )}
          </AvatarFallback>
        </Avatar>

        <span className="absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full border border-zinc-900 bg-violet-500 text-zinc-50 shadow-md transition-transform group-hover:scale-105">
          {isUploading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Camera className="size-3.5" strokeWidth={2} />
          )}
        </span>
      </button>
    </div>
  );
}
