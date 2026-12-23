import { NextResponse } from "next/server";
import {
  ListObjectsV2Command,
  type ListObjectsV2CommandOutput,
} from "@aws-sdk/client-s3";
import { createClient } from "@/lib/supabase/server";
import { r2Client, R2_BUCKET_NAME } from "@/lib/r2";

const R2_LIMIT_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB
const DB_LIMIT_BYTES = 500 * 1024 * 1024; // 500 MB

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|avi)$/i;

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    // 1. Listar todos os objetos no Cloudflare R2 (com paginação)
    let r2TotalBytes = 0;
    let r2FileCount = 0;
    let photosBytes = 0;
    let videosBytes = 0;
    let stickersBytes = 0;
    let avatarsBytes = 0;

    let continuationToken: string | undefined = undefined;
    do {
      const resp: ListObjectsV2CommandOutput = await r2Client.send(
        new ListObjectsV2Command({
          Bucket: R2_BUCKET_NAME,
          ContinuationToken: continuationToken,
        })
      );

      for (const obj of resp.Contents ?? []) {
        const size = Number(obj.Size ?? 0);
        const key = obj.Key ?? "";
        r2TotalBytes += size;
        r2FileCount += 1;

        if (key.startsWith("stickers/")) {
          stickersBytes += size;
        } else if (key.startsWith("avatars/")) {
          avatarsBytes += size;
        } else if (VIDEO_EXT_RE.test(key)) {
          videosBytes += size;
        } else {
          photosBytes += size;
        }
      }

      continuationToken = resp.IsTruncated
        ? resp.NextContinuationToken
        : undefined;
    } while (continuationToken);

    // 2. Tamanho do banco PostgreSQL no Supabase via RPC
    const { data: dbSizeRaw, error: dbErr } = await supabase.rpc(
      "get_db_size_bytes"
    );

    if (dbErr) {
      console.error("[system/storage] erro RPC get_db_size_bytes:", dbErr);
    }

    const dbBytes = Number(dbSizeRaw ?? 0);

    const r2Percent = Math.min(
      100,
      Number(((r2TotalBytes / R2_LIMIT_BYTES) * 100).toFixed(2))
    );
    const dbPercent = Math.min(
      100,
      Number(((dbBytes / DB_LIMIT_BYTES) * 100).toFixed(2))
    );

    return NextResponse.json(
      {
        r2: {
          totalBytes: r2TotalBytes,
          limitBytes: R2_LIMIT_BYTES,
          percent: r2Percent,
          fileCount: r2FileCount,
          breakdown: {
            photosBytes,
            videosBytes,
            stickersBytes,
            avatarsBytes,
          },
        },
        db: {
          totalBytes: dbBytes,
          limitBytes: DB_LIMIT_BYTES,
          percent: dbPercent,
        },
      },
      {
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      }
    );
  } catch (err) {
    console.error("[system/storage] erro ao consultar armazenamento:", err);
    return NextResponse.json(
      { error: "Erro ao consultar uso de armazenamento." },
      { status: 500 }
    );
  }
}
