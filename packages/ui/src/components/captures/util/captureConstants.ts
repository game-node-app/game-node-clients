import type { CSSProperties } from "react";
import type { CaptureCropDto } from "@repo/wrapper/server";
import { getS3StoredUpload } from "#@/util/getServerStoredImages";

/** Canonical capture moments, in the order the filter chips are rendered. */
export const CAPTURE_MOMENTS = [
  "landscape",
  "boss",
  "photo_mode",
  "build",
  "achievement",
  "funny",
  "endgame",
] as const;

export type CaptureMomentValue = (typeof CAPTURE_MOMENTS)[number];

/** `"all"` is the unfiltered state of the gallery moment filter. */
export type CaptureMomentFilter = CaptureMomentValue | "all";

/** Showcase layouts, in the order the editor lists them. */
export const CAPTURE_SHOWCASE_LAYOUTS = [
  "mosaic",
  "panorama",
  "film",
  "grid",
  "collage",
  "ultrawide",
] as const;

export type CaptureShowcaseLayoutValue =
  (typeof CAPTURE_SHOWCASE_LAYOUTS)[number];

/** Layouts reserved for supporters; free profiles only preview them. */
export const SUPPORTER_ONLY_LAYOUTS: ReadonlySet<CaptureShowcaseLayoutValue> =
  new Set(["collage"]);

/** Aspect ratios offered by the non-destructive showcase crop editor. */
export const CAPTURE_CROP_ASPECTS = ["16:9", "21:9", "original"] as const;

export type CaptureCropAspectValue = (typeof CAPTURE_CROP_ASPECTS)[number];

export const CAPTURE_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
export const CAPTURE_MAX_CAPTION_LENGTH = 280;
export const CAPTURE_MAX_SHOWCASE_SLOTS = 7;

export type CaptureVisibilityValue = "public" | "followers" | "private";
export type CaptureSortValue = "newest" | "oldest" | "most_liked";
/**
 * Sorts of the game page community gallery. `trending` pages with `offset`,
 * the other two with the same keyset cursor as the profile gallery.
 */
export type CaptureGameSortValue = "trending" | "newest" | "most_liked";
export type CaptureFeedCriteria = "following" | "all";

/**
 * The captures feed opens on Community (`all`) for everyone, including the
 * Home previews. Following stays an explicit opt-in that needs a signed-in
 * viewer.
 */
export const DEFAULT_CAPTURE_FEED_CRITERIA: CaptureFeedCriteria = "all";

export type CaptureSourceValue =
  | "upload"
  | "steam_public"
  | "console"
  | "mobile";

/** Public website origin; share links must not depend on the app's origin (mobile). */
const CAPTURE_PUBLIC_ORIGIN = "https://gamenode.app";

/**
 * Permalink of a capture, i.e. the URL the viewer's Share action copies. It
 * points at the website (`/captures/:id`) even when copied from the mobile app,
 * whose `window.location.origin` is the Capacitor scheme.
 */
export function getCaptureShareUrl(captureId: string): string {
  return `${CAPTURE_PUBLIC_ORIGIN}/captures/${encodeURIComponent(captureId)}`;
}

/** Public website permalink of a narrated capture album. */
export function getCaptureAlbumShareUrl(
  profileUserId: string,
  albumId: string,
): string {
  return `${CAPTURE_PUBLIC_ORIGIN}/profile/${encodeURIComponent(
    profileUserId,
  )}/captures/albums/${encodeURIComponent(albumId)}`;
}

const ABSOLUTE_URL_PREFIXES = [
  "http://",
  "https://",
  "blob:",
  "data:",
] as const;

/**
 * Resolves the renderable source of a capture. The API already returns a
 * renderable `imageUrl`, but queue previews and optimistic items may carry a
 * bare storage key, so both shapes are accepted.
 */
export function getCaptureImageUrl(
  storageKeyOrUrl: string | null | undefined,
): string | undefined {
  if (!storageKeyOrUrl) return undefined;

  const value = storageKeyOrUrl.trim();
  if (!value) return undefined;

  const lowerCaseValue = value.toLowerCase();
  const isAbsolute = ABSOLUTE_URL_PREFIXES.some((prefix) =>
    lowerCaseValue.startsWith(prefix),
  );

  return isAbsolute ? value : getS3StoredUpload(value);
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Translates the non-destructive crop (percentage coordinates, 0–100) into
 * inline CSS for an `<img>`. The original file is never touched: only the
 * focal point (`objectPosition`) and the optional zoom are applied, so the
 * full-resolution capture stays available in the viewer.
 */
export function getCaptureCropStyle(
  crop?: CaptureCropDto | null,
): CSSProperties {
  if (!crop) {
    return { objectFit: "cover" };
  }

  const centerX = clamp(
    (Number.isFinite(crop.x) ? crop.x : 0) +
      (Number.isFinite(crop.width) ? crop.width : 100) / 2,
    0,
    100,
  );
  const centerY = clamp(
    (Number.isFinite(crop.y) ? crop.y : 0) +
      (Number.isFinite(crop.height) ? crop.height : 100) / 2,
    0,
    100,
  );
  const zoom = clamp(Number.isFinite(crop.zoom) ? crop.zoom : 1, 1, 2);

  const style: CSSProperties = {
    objectFit: "cover",
    objectPosition: `${centerX}% ${centerY}%`,
  };

  if (zoom > 1) {
    style.transform = `scale(${zoom})`;
    style.transformOrigin = `${centerX}% ${centerY}%`;
  }

  return style;
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/**
 * Human readable file size (`38 MB`, `1,2 GB`). Locale-aware on purpose:
 * pt-BR uses the comma decimal separator the upload queue shows.
 */
export function formatCaptureBytes(bytes: number, locale?: string): string {
  const safeBytes = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;

  if (safeBytes < 1024) {
    return `${new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
    }).format(safeBytes)} ${BYTE_UNITS[0]}`;
  }

  const unitExponent = Math.min(
    Math.floor(Math.log(safeBytes) / Math.log(1024)),
    BYTE_UNITS.length - 1,
  );
  const value = safeBytes / 1024 ** unitExponent;
  // GB/TB under 10 keep one decimal (`5,0 GB`); KB/MB stay rounded (`38 MB`).
  const useDecimal = unitExponent >= 3 && value < 10;

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: useDecimal ? 1 : 0,
    maximumFractionDigits: useDecimal ? 1 : 0,
  }).format(value);

  return `${formatted} ${BYTE_UNITS[unitExponent]}`;
}

/**
 * Playtime in hours for capture metadata. Sub-10h values keep one decimal so
 * "right after the boss at 4.5 h" stays meaningful; anything else rounds.
 * Returns `null` when there is no usable playtime.
 */
export function formatCapturePlaytimeHours(minutes?: number | null): number | null {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) {
    return null;
  }

  const hours = minutes / 60;
  if (hours <= 0) return null;

  if (hours < 10) {
    return Math.round(hours * 10) / 10;
  }

  return Math.round(hours);
}

/** Compact counters used by tiles and feed headers (`1,2 mil`, `12 mil`). */
export function formatCompactCount(value: number, locale?: string): string {
  const safeValue = Number.isFinite(value) ? value : 0;

  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(safeValue);
}
