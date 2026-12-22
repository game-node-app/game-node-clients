import type { CaptureResponseDto } from "@repo/wrapper/server";

/** Portrait media is never taller than 4:5 and landscape never wider than 2.4:1. */
export const CAPTURE_MEDIA_MIN_RATIO = 4 / 5;
export const CAPTURE_MEDIA_MAX_RATIO = 2.4;
export const DEFAULT_CAPTURE_MEDIA_RATIO = 16 / 9;

export function getRawCaptureRatio(
  capture?: Pick<CaptureResponseDto, "width" | "height"> | null,
): number {
  if (capture && capture.width > 0 && capture.height > 0) {
    return capture.width / capture.height;
  }
  return DEFAULT_CAPTURE_MEDIA_RATIO;
}

export function getCaptureMediaRatio(
  capture?: Pick<CaptureResponseDto, "width" | "height"> | null,
): number {
  const ratio = getRawCaptureRatio(capture);
  return Math.min(
    Math.max(ratio, CAPTURE_MEDIA_MIN_RATIO),
    CAPTURE_MEDIA_MAX_RATIO,
  );
}

/** True when the source image is portrait and must be shown whole (no crop). */
export function isPortraitCapture(
  capture?: Pick<CaptureResponseDto, "width" | "height"> | null,
): boolean {
  return getRawCaptureRatio(capture) < 1;
}
