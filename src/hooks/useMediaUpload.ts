"use client";

import { useCallback, useState } from "react";
import imageCompression from "browser-image-compression";
import { toast } from "sonner";

const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25MB
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

export type UploadedMedia = {
  publicUrl: string;
  type: "image" | "video";
  fileName: string;
};

type PresignResponse = {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  error?: string;
};

function putFileWithProgress(
  uploadUrl: string,
  file: Blob,
  contentType: string,
  onProgress: (loaded: number, total: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", contentType);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded, event.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Falha no upload (${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Erro de rede durante o envio do arquivo."));
    };

    xhr.send(file);
  });
}

export type PreparedMediaFile = {
  blob: Blob;
  fileName: string;
  fileType: string;
  mediaType: "image" | "video";
};

export async function prepareMediaFile(
  file: File
): Promise<PreparedMediaFile | null> {
  const isImage = file.type.startsWith("image/");
  const isVideo =
    file.type === "video/mp4" ||
    file.type === "video/webm" ||
    file.type === "video/quicktime";

  if (!isImage && !isVideo) {
    toast.error(`Formato não suportado: ${file.name}`);
    return null;
  }

  if (isVideo) {
    if (file.size > MAX_VIDEO_BYTES) {
      toast.error(
        `O vídeo "${file.name}" ultrapassa o limite máximo de 25MB.`
      );
      return null;
    }
    return {
      blob: file,
      fileName: file.name,
      fileType: file.type,
      mediaType: "video",
    };
  }

  const compressed = await imageCompression(file, {
    maxWidthOrHeight: 1600,
    maxSizeMB: 0.35,
    useWebWorker: true,
    fileType: "image/webp",
  });

  if (compressed.size > MAX_IMAGE_BYTES) {
    toast.error(`A imagem "${file.name}" ultrapassa o limite de 5MB.`);
    return null;
  }

  const baseName = file.name.replace(/\.[^.]+$/, "");
  return {
    blob: compressed,
    fileName: `${baseName}.webp`,
    fileType: "image/webp",
    mediaType: "image",
  };
}

export async function uploadPreparedBlobToR2(
  item: PreparedMediaFile,
  folder = "events",
  onProgress?: (loaded: number, total: number) => void
): Promise<UploadedMedia> {
  const presignRes = await fetch("/api/upload/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: item.fileName,
      fileType: item.fileType,
      fileSize: item.blob.size,
      folder,
    }),
  });

  const presignData = (await presignRes.json()) as PresignResponse;

  if (!presignRes.ok || !presignData.uploadUrl) {
    throw new Error(
      presignData.error ?? "Não foi possível autorizar o upload."
    );
  }

  await putFileWithProgress(
    presignData.uploadUrl,
    item.blob,
    item.fileType,
    onProgress ?? (() => {})
  );

  return {
    publicUrl: presignData.publicUrl,
    type: item.mediaType,
    fileName: item.fileName,
  };
}

export function useMediaUpload() {
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setProgress(0);
    setError(null);
  }, []);

  const uploadFiles = useCallback(
    async (
      files: File[] | FileList,
      folder = "events"
    ): Promise<UploadedMedia[]> => {
      const fileArray = Array.from(files);
      if (fileArray.length === 0) return [];

      setIsUploading(true);
      setProgress(0);
      setError(null);

      try {
        const prepared: Array<{
          blob: Blob;
          fileName: string;
          fileType: string;
          mediaType: "image" | "video";
        }> = [];

        for (const file of fileArray) {
          const item = await prepareMediaFile(file);
          if (item) prepared.push(item);
        }

        if (prepared.length === 0) {
          return [];
        }

        const totalBytes = prepared.reduce((acc, item) => acc + item.blob.size, 0);
        const loadedPerFile = new Array<number>(prepared.length).fill(0);

        const results: UploadedMedia[] = [];

        for (let i = 0; i < prepared.length; i++) {
          const item = prepared[i];

          const presignRes = await fetch("/api/upload/presign", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: item.fileName,
              fileType: item.fileType,
              fileSize: item.blob.size,
              folder,
            }),
          });

          const presignData = (await presignRes.json()) as PresignResponse;

          if (!presignRes.ok || !presignData.uploadUrl) {
            throw new Error(
              presignData.error ?? "Não foi possível autorizar o upload."
            );
          }

          await putFileWithProgress(
            presignData.uploadUrl,
            item.blob,
            item.fileType,
            (loaded) => {
              loadedPerFile[i] = loaded;
              const sumLoaded = loadedPerFile.reduce((a, b) => a + b, 0);
              const pct = totalBytes > 0 ? Math.round((sumLoaded / totalBytes) * 100) : 100;
              setProgress(Math.min(100, pct));
            }
          );

          loadedPerFile[i] = item.blob.size;
          const sumLoaded = loadedPerFile.reduce((a, b) => a + b, 0);
          setProgress(
            totalBytes > 0
              ? Math.min(100, Math.round((sumLoaded / totalBytes) * 100))
              : 100
          );

          results.push({
            publicUrl: presignData.publicUrl,
            type: item.mediaType,
            fileName: item.fileName,
          });
        }

        return results;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Erro ao enviar mídia.";
        setError(message);
        toast.error(message);
        return [];
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  const uploadFile = useCallback(
    async (file: File, folder = "events"): Promise<UploadedMedia | null> => {
      const uploaded = await uploadFiles([file], folder);
      return uploaded[0] ?? null;
    },
    [uploadFiles]
  );

  return {
    uploadFiles,
    uploadFile,
    progress,
    isUploading,
    error,
    reset,
  };
}
