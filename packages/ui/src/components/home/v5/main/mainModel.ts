import { stripReviewCaptureMarkers } from "#@/components/review/captures/reviewCaptureContentModel";
/**
 * Pure formatting helpers of the Home V5 main-column sections. They return data
 * only; localized copy comes from the translation keys at the call site.
 */

/** BCP-47 locale of the app language used by `Intl` (`pt*` → pt-BR, else en). */
export function getHomeV5MainLocale(language: string | undefined): string {
  return language?.toLowerCase().startsWith("pt") ? "pt-BR" : "en";
}

/**
 * One-decimal review score with the locale separator (0–5 scale, e.g. `4,9`).
 * Returns `null` when there is no score to show.
 */
export function formatHomeV5Score(
  value: number | null | undefined,
  language: string | undefined,
): string | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null;

  return new Intl.NumberFormat(getHomeV5MainLocale(language), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Five star slots of a 0–5 rating, rounding to the nearest whole star
 * (a 4.5 review shows 5 filled stars, 4.2 shows 4).
 */
export function getHomeV5StarStates(rating: number): boolean[] {
  const filled = Number.isFinite(rating)
    ? Math.min(5, Math.max(0, Math.round(rating)))
    : 0;

  return Array.from({ length: 5 }, (_, index) => index < filled);
}

const BLOCK_END_RE = /<\/(p|div|li|h[1-6]|blockquote)>|<br\s*\/?>/gi;
const TAG_RE = /<[^>]*>/g;

/** Plain-text excerpt of a review's HTML body (no DOM required). */
export function extractHomeV5ReviewExcerpt(
  html: string | null | undefined,
): string {
  if (!html) return "";
  const withoutCaptureMarkers = stripReviewCaptureMarkers(html);
  if (!withoutCaptureMarkers) return "";

  const withBreaks = withoutCaptureMarkers.replace(BLOCK_END_RE, " ");

  let text: string;
  if (typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(withBreaks, "text/html");
    text = doc.body.textContent ?? "";
  } else {
    // SSR: DOMParser is unavailable; entities are rare in editor HTML and
    // leaving them untouched is better than dropping the text.
    text = withBreaks.replace(TAG_RE, " ");
  }

  return text.replace(/\s+/g, " ").trim();
}

/** `@user · Game` line shared by the capture tiles (game omitted when unknown). */
export function formatHomeV5CaptureMeta(
  username: string,
  gameName?: string | null,
): string {
  const handle = `@${username.trim().replace(/^@+/, "")}`;
  const game = gameName?.trim();

  return game ? `${handle} · ${game}` : handle;
}

/**
 * Splits the trending list into the featured tile and the cover tiles of the
 * web row: the first item is the spotlight, the next `coverCount` are covers.
 */
export function pickHomeV5Trending<T>(
  items: readonly T[] | undefined,
  featuredCount: number,
  coverCount: number,
): { featured: T[]; covers: T[] } {
  const list = items ?? [];

  return {
    featured: list.slice(0, featuredCount),
    covers: list.slice(featuredCount, featuredCount + coverCount),
  };
}

/**
 * Groups the secondary captures into stacked columns of up to two tiles.
 * A trailing lone capture keeps its own column and fills the full height.
 */
export function chunkHomeV5CaptureColumns<T>(
  items: readonly T[],
): Array<Array<T>> {
  const columns: Array<Array<T>> = [];
  for (let index = 0; index < items.length; index += 2) {
    columns.push(items.slice(index, index + 2));
  }
  return columns;
}
