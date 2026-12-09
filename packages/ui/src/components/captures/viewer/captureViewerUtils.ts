import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/pt-br";

dayjs.extend(relativeTime);

/**
 * Small formatting helpers shared by the capture viewer surfaces. They are
 * kept outside the components so the mobile sheet and the desktop detail
 * panel always render the same relative times and numbers.
 */

export function getViewerDayjsLocale(language: string | undefined): string {
  return language?.toLowerCase().startsWith("pt") ? "pt-br" : "en";
}

/** `Published 2 hours ago`, localized through dayjs (`há 2 horas`). */
export function formatViewerRelativeTime(
  value: string | null | undefined,
  language: string | undefined,
): string | undefined {
  if (!value) return undefined;

  const parsed = dayjs(value);

  if (!parsed.isValid()) return undefined;

  return parsed.locale(getViewerDayjsLocale(language)).fromNow();
}

/** Original capture date shown in the automatic context card. */
export function formatViewerDate(
  value: string | null | undefined,
): string | undefined {
  if (!value) return undefined;

  const parsed = dayjs(value);

  return parsed.isValid() ? parsed.format("DD/MM/YYYY HH:mm") : undefined;
}

/** Playtime in hours with the locale decimal separator (`4,5`, `12`). */
export function formatHoursLabel(
  minutes: number | null | undefined,
  language: string | undefined,
): string | undefined {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) {
    return undefined;
  }

  const hours = minutes / 60;

  return new Intl.NumberFormat(language, {
    maximumFractionDigits: 1,
  }).format(Math.round(hours * 10) / 10);
}

/** Reduces `2560 × 1440` to the friendlier `16:9` metadata label. */
export function simplifyAspectRatio(
  width: number | null | undefined,
  height: number | null | undefined,
): string | undefined {
  if (
    width == null ||
    height == null ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return undefined;
  }

  const greatestCommonDivisor = (a: number, b: number): number =>
    b === 0 ? a : greatestCommonDivisor(b, a % b);

  const divisor = greatestCommonDivisor(Math.round(width), Math.round(height));

  return `${Math.round(width / divisor)}:${Math.round(height / divisor)}`;
}

/* -------------------------------------------------------------------------- */
/*                         Image zoom (viewer + mobile)                       */
/* -------------------------------------------------------------------------- */

export interface CaptureImageZoom {
  scale: number;
  x: number;
  y: number;
}

/** Layout sizes needed to keep the photo covering its viewport. */
export interface CaptureImageZoomBounds {
  imageWidth: number;
  imageHeight: number;
  containerWidth: number;
  containerHeight: number;
}

export const CAPTURE_IMAGE_MIN_ZOOM = 1;
export const CAPTURE_IMAGE_MAX_ZOOM = 4;

const IDENTITY_ZOOM: CaptureImageZoom = { scale: 1, x: 0, y: 0 };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * Keeps the scale inside the viewer limits, drops the pan at 1x and stops the
 * photo from being dragged away from its own borders (no blank gaps).
 */
export function clampCaptureImageZoom(
  zoom: CaptureImageZoom,
  bounds?: CaptureImageZoomBounds,
): CaptureImageZoom {
  const scale = clamp(
    zoom.scale,
    CAPTURE_IMAGE_MIN_ZOOM,
    CAPTURE_IMAGE_MAX_ZOOM,
  );

  if (scale <= CAPTURE_IMAGE_MIN_ZOOM) {
    return { ...IDENTITY_ZOOM };
  }

  const maxX = bounds
    ? Math.max(0, (bounds.imageWidth * scale - bounds.containerWidth) / 2)
    : 0;
  const maxY = bounds
    ? Math.max(0, (bounds.imageHeight * scale - bounds.containerHeight) / 2)
    : 0;

  return {
    scale,
    x: clamp(zoom.x, -maxX, maxX),
    y: clamp(zoom.y, -maxY, maxY),
  };
}

/**
 * Zooms from `previous` to `nextScale`. When `focus` is given (offset in CSS
 * pixels from the container center, e.g. a pinch midpoint), the same point
 * stays under the fingers instead of drifting towards the center.
 */
export function zoomCaptureImage(
  previous: CaptureImageZoom,
  nextScale: number,
  bounds?: CaptureImageZoomBounds,
  focus?: { x: number; y: number },
): CaptureImageZoom {
  const scale = clamp(
    Number.isFinite(nextScale) ? nextScale : previous.scale,
    CAPTURE_IMAGE_MIN_ZOOM,
    CAPTURE_IMAGE_MAX_ZOOM,
  );

  if (scale === previous.scale) {
    return clampCaptureImageZoom(previous, bounds);
  }

  const ratio = scale / previous.scale;
  const x = focus ? focus.x - (focus.x - previous.x) * ratio : previous.x;
  const y = focus ? focus.y - (focus.y - previous.y) * ratio : previous.y;

  return clampCaptureImageZoom({ scale, x, y }, bounds);
}

/** Swipe distance (px) that flips to the previous/next capture. */
export const CAPTURE_SWIPE_THRESHOLD = 45;

/** Dragged distance (px) that flips the mobile sheet between its states. */
export const MOBILE_SHEET_SNAP_DISTANCE = 60;

/**
 * Which state the mobile sheet should settle in after a drag: a decisive
 * pull wins, otherwise it goes to the nearer end.
 */
export function getMobileSheetExpandedAfterDrag({
  distance,
  height,
  minHeight,
  maxHeight,
}: {
  /** Pointer travel in px; negative means it was pulled up. */
  distance: number;
  /** Height the sheet had at release, in px. */
  height: number;
  minHeight: number;
  maxHeight: number;
}): boolean {
  if (distance <= -MOBILE_SHEET_SNAP_DISTANCE) return true;
  if (distance >= MOBILE_SHEET_SNAP_DISTANCE) return false;

  return height > (minHeight + maxHeight) / 2;
}

/**
 * Slice of `items` shown by the mobile pager dots: at most `size` dots,
 * slid so the current item stays inside (centered when possible). Each
 * entry keeps its real index so labels and `goTo` target the right capture.
 */
export function getPagerWindow<T>(
  items: readonly T[],
  currentIndex: number,
  size = 7,
): { entry: T; index: number }[] {
  const start = Math.max(
    0,
    Math.min(currentIndex - Math.floor(size / 2), items.length - size),
  );

  return items
    .slice(start, start + size)
    .map((entry, offset) => ({ entry, index: start + offset }));
}
