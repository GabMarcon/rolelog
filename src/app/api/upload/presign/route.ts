import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createClient } from "@/lib/supabase/server";
import { r2Client, R2_BUCKET_NAME, R2_PUBLIC_URL } from "@/lib/r2";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25MB

const ALLOWED_VIDEO_MIMES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

function isAllowedMime(fileType: string): { valid: boolean; isVideo: boolean } {
  if (fileType.startsWith("image/")) {
    return { valid: true, isVideo: false };
  }
  if (ALLOWED_VIDEO_MIMES.has(fileType)) {
    return { valid: true, isVideo: true };
  }
  return { valid: false, isVideo: false };
}

function getExtension(fileName: string, fileType: string): string {
  if (fileType === "image/webp") return "webp";
  if (fileType === "video/mp4") return "mp4";
  if (fileType === "video/webm") return "webm";
  if (fileType === "video/quicktime") return "mov";

  const parts = fileName.split(".");
  if (parts.length > 1) {
    const ext = parts[parts.length - 1].toLowerCase().replace(/[^a-z0-9]/g, "");
    if (ext) return ext;
  }

  return fileType.split("/")[1]?.replace(/[^a-z0-9]/g, "") || "bin";
}

function sanitizeFolder(folder?: string): string {
  const cleaned = (folder ?? "events")
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.\./g, "")
    .replace(/[^a-zA-Z0-9/_-]/g, "");
  return cleaned || "events";
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Não autenticado." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      fileName?: string;
      fileType?: string;
      fileSize?: number;
      folder?: string;
    };

    const fileName = String(body.fileName ?? "").trim();
    const fileType = String(body.fileType ?? "").trim().toLowerCase();
    const fileSize = Number(body.fileSize ?? 0);
    const folder = sanitizeFolder(body.folder);

    if (!fileName || !fileType || !Number.isFinite(fileSize) || fileSize <= 0) {
      return NextResponse.json(
        { error: "Parâmetros de arquivo inválidos." },
        { status: 400 }
      );
    }

    const { valid, isVideo } = isAllowedMime(fileType);
    if (!valid) {
      return NextResponse.json(
        {
          error:
            "Formato não suportado. Envie imagens ou vídeos MP4, WebM ou MOV.",
        },
        { status: 400 }
      );
    }

    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (fileSize > maxBytes) {
      return NextResponse.json(
        {
          error: isVideo
            ? "O vídeo excede o limite de 25MB."
            : "A imagem excede o limite de 5MB.",
        },
        { status: 400 }
      );
    }

    const ext = getExtension(fileName, fileType);
    const key = `${folder}/${user.id}/${Date.now()}-${randomUUID()}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      ContentType: fileType,
    });

    const uploadUrl = await getSignedUrl(r2Client, command, {
      expiresIn: 300,
    });

    const publicUrl = `${R2_PUBLIC_URL}/${key}`;

    return NextResponse.json({
      uploadUrl,
      publicUrl,
      key,
    });
  } catch (error) {
    console.error("[presign] erro ao gerar URL de upload:", error);
    return NextResponse.json(
      { error: "Erro interno ao preparar o upload." },
      { status: 500 }
    );
  }
}
