/**
 * Browser-side fallback for captures above the 25 MB upload limit. W4 offers
 * an "Optimize" action on oversized queue items; this re-encodes the image to
 * WebP at a smaller resolution and drops the quality until it fits.
 *
 * The original file is never mutated or replaced on the server: the generated
 * file is uploaded instead, preserving the base name with a `.webp` suffix.
 */

const DEFAULT_MAX_BYTES = 24 * 1024 * 1024;
const MAX_DIMENSION = 3840;
const WEBP_QUALITY_STEPS = [0.9, 0.8, 0.7] as const;

type CaptureImageSource = HTMLImageElement | ImageBitmap;

export interface LoadedCaptureImage {
  source: CaptureImageSource;
  width: number;
  height: number;
  dispose: () => void;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export async function loadCaptureImage(file: File): Promise<LoadedCaptureImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        dispose: () => bitmap.close(),
      };
    } catch {
      // Safari/older browsers may reject formats supported by <img>.
    }
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("Could not read the capture image."));
      element.src = objectUrl;
    });

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("The capture image has no readable dimensions.");
    }

    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      dispose: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

export function getWebpFilename(originalName: string) {
  const baseName = originalName.replace(/\.[^./\\]+$/, "").trim();

  return `${baseName || "capture"}.webp`;
}

/**
 * Re-encodes `file` until it is at most `maxBytes` (24 MB by default, leaving
 * a margin under the 25 MB hard limit). Images already inside the limit are
 * returned untouched.
 */
export async function optimizeCaptureFile(
  file: File,
  maxBytes = DEFAULT_MAX_BYTES,
): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image captures can be optimized.");
  }

  if (file.size <= maxBytes) {
    return file;
  }

  if (typeof document === "undefined") {
    throw new Error("Capture optimization requires a browser.");
  }

  const image = await loadCaptureImage(file);

  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(image.width, image.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not prepare the capture optimizer canvas.");
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image.source, 0, 0, canvas.width, canvas.height);

    let lastBlob: Blob | null = null;

    for (const quality of WEBP_QUALITY_STEPS) {
      const blob = await canvasToBlob(canvas, "image/webp", quality);

      if (!blob) continue;

      lastBlob = blob;

      if (blob.size <= maxBytes) {
        return new File([blob], getWebpFilename(file.name), {
          type: blob.type || "image/webp",
          lastModified: file.lastModified,
        });
      }
    }

    if (!lastBlob) {
      throw new Error("The browser could not encode this capture.");
    }

    // Still above the target after the lowest quality: hand back the smallest
    // result so the queue can show the real size instead of a broken preview.
    return new File([lastBlob], getWebpFilename(file.name), {
      type: lastBlob.type || "image/webp",
      lastModified: file.lastModified,
    });
  } finally {
    image.dispose();
  }
}
