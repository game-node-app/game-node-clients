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
