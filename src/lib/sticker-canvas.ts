export type StickerMode = "cutout" | "circle" | "square";

export type CropAreaPixels = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível carregar a imagem."));
    img.src = url;
  });
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível decodificar a imagem."));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Falha ao exportar figurinha."));
      },
      mimeType,
      quality
    );
  });
}

/**
 * Gera recorte quadrado exato (512x512) a partir da área selecionada no react-easy-crop.
 */
export async function cropImageToBlob(
  imageSrc: string,
  croppedAreaPixels: CropAreaPixels,
  size = 512
): Promise<Blob> {
  const img = await loadImageFromUrl(imageSrc);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível.");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    img,
    croppedAreaPixels.x,
    croppedAreaPixels.y,
    croppedAreaPixels.width,
    croppedAreaPixels.height,
    0,
    0,
    size,
    size
  );

  return canvasToBlob(canvas, "image/png");
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Renderiza a figurinha final 512x512 em image/webp preservando canal alpha.
 */
export async function renderFinalSticker({
  sourceBlob,
  mode,
  whiteBorder,
  size = 512,
}: {
  sourceBlob: Blob;
  mode: StickerMode;
  whiteBorder: boolean;
  size?: number;
}): Promise<Blob> {
  const img = await loadImageFromBlob(sourceBlob);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível.");

  ctx.clearRect(0, 0, size, size);

  const borderPx = whiteBorder ? Math.round(size * 0.028) : 0; // ~14px em 512x512
  const pad = borderPx + 6;
  const innerSize = size - pad * 2;

  if (mode === "circle") {
    const center = size / 2;
    const radius = innerSize / 2;

    if (whiteBorder) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius + borderPx * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, pad, pad, innerSize, innerSize);
    ctx.restore();

    return canvasToBlob(canvas, "image/webp", 0.92);
  }

  if (mode === "square") {
    const cornerRadius = Math.round(innerSize * 0.16);

    if (whiteBorder) {
      ctx.save();
      drawRoundedRectPath(
        ctx,
        pad - borderPx * 0.5,
        pad - borderPx * 0.5,
        innerSize + borderPx,
        innerSize + borderPx,
        cornerRadius + Math.round(borderPx * 0.4)
      );
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    drawRoundedRectPath(ctx, pad, pad, innerSize, innerSize, cornerRadius);
    ctx.clip();
    ctx.drawImage(img, pad, pad, innerSize, innerSize);
    ctx.restore();

    return canvasToBlob(canvas, "image/webp", 0.92);
  }

  // Modo "cutout": desenha silhueta branca contínua atrás do recorte transparente
  if (whiteBorder) {
    const silhouette = document.createElement("canvas");
    silhouette.width = size;
    silhouette.height = size;
    const sCtx = silhouette.getContext("2d");
    if (sCtx) {
      sCtx.drawImage(img, pad, pad, innerSize, innerSize);
      sCtx.globalCompositeOperation = "source-in";
      sCtx.fillStyle = "#ffffff";
      sCtx.fillRect(0, 0, size, size);

      const steps = 24;
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const dx = Math.cos(angle) * borderPx;
        const dy = Math.sin(angle) * borderPx;
        ctx.drawImage(silhouette, dx, dy);
      }
      // Preenchimento intermediário para borda 100% contínua
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const dx = Math.cos(angle) * (borderPx * 0.5);
        const dy = Math.sin(angle) * (borderPx * 0.5);
        ctx.drawImage(silhouette, dx, dy);
      }
    }
  }

  ctx.drawImage(img, pad, pad, innerSize, innerSize);
  return canvasToBlob(canvas, "image/webp", 0.92);
}
