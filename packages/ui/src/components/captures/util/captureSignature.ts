import type { CaptureCropDto } from "@repo/wrapper/server";
import {
  canvasToBlob,
  getWebpFilename,
  loadCaptureImage,
} from "./captureClientOptimize";

/** Narrowest and widest frames the capture surfaces show without cutting more. */
const MIN_VISIBLE_RATIO = 4 / 5;
const MAX_VISIBLE_RATIO = 16 / 9;
const MAX_BYTES = 24 * 1024 * 1024;
const QUALITY_STEPS = [0.92, 0.84, 0.74] as const;

export interface CaptureSignatureAuthor {
  username: string;
  avatarUrl?: string;
}

/**
 * Part of the photo that stays visible after the author's crop (percentages)
 * and the centered `object-cover` of the feed and draft frames.
 */
export function getCaptureSignatureRegion(
  width: number,
  height: number,
  crop?: CaptureCropDto | null,
) {
  let x = crop ? (crop.x / 100) * width : 0;
  let y = crop ? (crop.y / 100) * height : 0;
  let regionWidth = crop ? (crop.width / 100) * width : width;
  let regionHeight = crop ? (crop.height / 100) * height : height;
  const ratio = regionWidth / regionHeight;

  if (ratio > MAX_VISIBLE_RATIO) {
    const visible = regionHeight * MAX_VISIBLE_RATIO;
    x += (regionWidth - visible) / 2;
    regionWidth = visible;
  } else if (ratio < MIN_VISIBLE_RATIO) {
    const visible = regionWidth / MIN_VISIBLE_RATIO;
    y += (regionHeight - visible) / 2;
    regionHeight = visible;
  }

  return { x, y, width: regionWidth, height: regionHeight };
}

/** The avatar as a bitmap, or `null` when it cannot be read (CORS, offline). */
async function loadAvatar(url?: string): Promise<ImageBitmap | null> {
  if (!url || typeof createImageBitmap !== "function") return null;

  try {
    const response = await fetch(url, { mode: "cors", cache: "no-cache" });
    if (!response.ok) return null;
    return await createImageBitmap(await response.blob());
  } catch {
    return null;
  }
}

/**
 * Burns the author's avatar and `@username` into the top-right corner of the
 * photo, so the attribution travels with downloads and screenshots. This
 * changes the uploaded pixels for good.
 */
export async function stampCaptureSignature(
  file: File,
  author: CaptureSignatureAuthor,
  crop?: CaptureCropDto | null,
): Promise<File> {
  const image = await loadCaptureImage(file);
  const avatar = await loadAvatar(author.avatarUrl);

  try {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare the capture canvas.");

    context.drawImage(image.source, 0, 0);

    const region = getCaptureSignatureRegion(image.width, image.height, crop);
    const fontSize = Math.max(
      14,
      Math.round(Math.min(region.width, region.height) * 0.032),
    );
    const radius = fontSize * 0.95;
    const gap = fontSize * 0.45;
    const right = region.x + region.width - fontSize;
    const centerY = region.y + fontSize + radius;
    const label = `@${author.username}`;

    context.font = `600 ${fontSize}px Roboto, system-ui, sans-serif`;
    context.textBaseline = "middle";
    context.textAlign = "right";

    // theme-exempt: baked into the photo, so it cannot follow the UI theme.
    const ink = "#ffffff";
    // theme-exempt: shadow that keeps the signature legible on bright photos.
    const shadow = "rgba(0, 0, 0, 0.75)";
    context.shadowColor = shadow;
    context.shadowBlur = fontSize * 0.35;
    context.shadowOffsetY = fontSize * 0.08;
    context.fillStyle = ink;
    context.fillText(label, right, centerY);

    const centerX = right - context.measureText(label).width - gap - radius;

    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    // theme-exempt: backdrop of the initials when there is no avatar.
    context.fillStyle = "#1f1f23";
    context.fill();
    context.shadowColor = "transparent";

    if (avatar) {
      const side = Math.min(avatar.width, avatar.height);
      context.save();
      context.clip();
      context.drawImage(
        avatar,
        (avatar.width - side) / 2,
        (avatar.height - side) / 2,
        side,
        side,
        centerX - radius,
        centerY - radius,
        radius * 2,
        radius * 2,
      );
      context.restore();
    } else {
      context.fillStyle = ink;
      context.textAlign = "center";
      context.fillText(
        author.username.slice(0, 2).toUpperCase(),
        centerX,
        centerY,
      );
    }

    let blob: Blob | null = null;
    for (const quality of QUALITY_STEPS) {
      blob = await canvasToBlob(canvas, "image/webp", quality);
      if (blob && blob.size <= MAX_BYTES) break;
    }
    if (!blob) throw new Error("The browser could not encode the photo.");

    const name =
      blob.type === "image/webp"
        ? getWebpFilename(file.name)
        : file.name.replace(/\.[^./\\]+$/, "") + ".png";

    return new File([blob], name, {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } finally {
    avatar?.close();
    image.dispose();
  }
}
