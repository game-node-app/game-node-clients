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

export type HomeV5CaptureBlock<T> =
  /** Two columns: a large landscape over up to two small ones. */
  | { kind: "wide"; large: T; small: T[] }
  /** One column, full height. */
  | { kind: "portrait"; item: T }
  /**
   * One column of small landscapes. `split` marks a portrait column that is
   * showing two landscapes for now, and so changes as a whole.
   */
  | { kind: "stack"; items: T[]; split?: boolean };

/**
 * Arranges the mosaic from left to right so two portraits never touch: they
 * take the outer columns, with landscapes between them. Phones (`compact`) have
 * half the width, so they draw at most one portrait. Only a feed with no
 * landscape at all puts portraits side by side.
 */
export function packHomeV5CaptureBlocks<T>(
  items: readonly T[],
  isPortrait: (item: T) => boolean,
  compact = false,
): Array<HomeV5CaptureBlock<T>> {
  const portraits = items.filter(isPortrait);
  const landscapes = items.filter((item) => !isPortrait(item));
  const portrait = (item: T): HomeV5CaptureBlock<T> => ({
    kind: "portrait",
    item,
  });
  const wide = (start: number): Array<HomeV5CaptureBlock<T>> => {
    const [large, ...small] = landscapes.slice(start, start + 3);
    return large === undefined ? [] : [{ kind: "wide", large, small }];
  };
  const stack = (start: number): Array<HomeV5CaptureBlock<T>> => {
    const tiles = landscapes.slice(start, start + 3);
    return tiles.length === 0 ? [] : [{ kind: "stack", items: tiles }];
  };

  if (landscapes.length === 0) {
    return portraits.slice(0, compact ? 2 : 4).map(portrait);
  }

  const [first, second] = portraits;
  if (first === undefined) {
    return compact ? wide(0) : [...wide(0), ...wide(3)];
  }

  const leading = isPortrait(items[0]!);
  if (compact) {
    const blocks = [portrait(first), ...stack(0)];
    return leading ? blocks : blocks.reverse();
  }

  if (second !== undefined) {
    return [portrait(first), ...wide(0), portrait(second)];
  }

  const blocks = [portrait(first), ...stack(3), ...wide(0)];
  return leading ? blocks : blocks.reverse();
}

/**
 * Replaces the content of one frame with captures that are off screen, or
 * returns null when none of them fits it. `hidden` is updated in place, with
 * what leaves the screen going to the back of the queue.
 */
function swapHomeV5CaptureFrame<T>(
  block: HomeV5CaptureBlock<T>,
  tile: number,
  hidden: T[],
  isPortrait: (item: T) => boolean,
): HomeV5CaptureBlock<T> | null {
  const take = (portrait: boolean, count: number) => {
    const found = hidden
      .filter((item) => isPortrait(item) === portrait)
      .slice(0, count);
    if (found.length < count) return null;
    for (const item of found) hidden.splice(hidden.indexOf(item), 1);
    return found;
  };
  const column = (
    shown: T[],
    portraitFirst: boolean,
  ): HomeV5CaptureBlock<T> | null => {
    for (const portrait of [portraitFirst, !portraitFirst]) {
      const next = take(portrait, portrait ? 1 : 2);
      if (!next) continue;
      hidden.push(...shown);
      return portrait
        ? { kind: "portrait", item: next[0]! }
        : { kind: "stack", items: next, split: true };
    }
    return null;
  };

  // A portrait column splits in two, and a split one goes back to a portrait.
  if (block.kind === "portrait") return column([block.item], false);
  if (block.kind === "stack" && block.split) return column(block.items, true);

  const next = take(false, 1)?.[0];
  if (next === undefined) return null;
  const replace = (items: T[], index: number) => {
    hidden.push(items[index]!);
    return items.map((item, at) => (at === index ? next : item));
  };

  if (block.kind === "stack") {
    return { ...block, items: replace(block.items, tile) };
  }
  if (tile === 0) {
    hidden.push(block.large);
    return { ...block, large: next };
  }
  return { ...block, small: replace(block.small, tile - 1) };
}

/**
 * The mosaic after `steps` turns. Each turn swaps every frame, left to right,
 * so what one frame gives up can feed the next; a frame nothing off screen fits
 * keeps its photos.
 */
export function rotateHomeV5CaptureBlocks<T>(
  initial: Array<HomeV5CaptureBlock<T>>,
  items: readonly T[],
  isPortrait: (item: T) => boolean,
  steps: number,
): Array<HomeV5CaptureBlock<T>> {
  const frames = initial.flatMap((block, index) => {
    const tiles =
      block.kind === "wide"
        ? 1 + block.small.length
        : block.kind === "stack" && !block.split
          ? block.items.length
          : 1;
    return Array.from({ length: tiles }, (_, tile) => ({ index, tile }));
  });
  const shown = new Set(
    initial.flatMap((block) => {
      if (block.kind === "portrait") return [block.item];
      if (block.kind === "stack") return block.items;
      return [block.large, ...block.small];
    }),
  );
  const hidden = items.filter((item) => !shown.has(item));
  const blocks = [...initial];

  for (let step = 0; step < steps; step += 1) {
    for (const { index, tile } of frames) {
      const next = swapHomeV5CaptureFrame(
        blocks[index]!,
        tile,
        hidden,
        isPortrait,
      );
      if (next) blocks[index] = next;
    }
  }

  return blocks;
}
