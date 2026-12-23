import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME ?? "rolelog-media";
export const R2_PUBLIC_URL = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "").replace(
  /\/+$/,
  ""
);

export const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: accessKeyId ?? "",
    secretAccessKey: secretAccessKey ?? "",
  },
});

export function extractR2KeyFromUrl(
  url: string | null | undefined
): string | null {
  if (!url || !R2_PUBLIC_URL) return null;
  const prefix = `${R2_PUBLIC_URL}/`;
  if (!url.startsWith(prefix)) return null;
  const key = decodeURIComponent(url.slice(prefix.length).split("?")[0]);
  return key || null;
}

export async function deleteR2Keys(keys: string[]): Promise<void> {
  const uniqueKeys = Array.from(new Set(keys.filter(Boolean)));
  if (uniqueKeys.length === 0) return;

  try {
    if (uniqueKeys.length === 1) {
      await r2Client.send(
        new DeleteObjectCommand({
          Bucket: R2_BUCKET_NAME,
          Key: uniqueKeys[0],
        })
      );
      return;
    }

    for (let i = 0; i < uniqueKeys.length; i += 1000) {
      const chunk = uniqueKeys.slice(i, i + 1000);
      await r2Client.send(
        new DeleteObjectsCommand({
          Bucket: R2_BUCKET_NAME,
          Delete: {
            Objects: chunk.map((Key) => ({ Key })),
            Quiet: true,
          },
        })
      );
    }
  } catch (err) {
    console.error("[deleteR2Keys] erro ao remover objetos do R2:", err);
  }
}
