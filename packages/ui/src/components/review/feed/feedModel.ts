import type { TFunction } from "i18next";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import {
  hasReviewCaptureMarker,
  stripReviewCaptureMarkers,
} from "../captures/reviewCaptureContentModel";

export const REVIEW_FEED_RATINGS = [
  0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5,
] as const;

export type ReviewFeedRating = (typeof REVIEW_FEED_RATINGS)[number];

export type ReviewFeedTab = "recent" | "trending" | "following";

export type ReviewVariant = "scoreOnly" | "phrase" | "text";

export type ReviewFeedBlock =
  | {
      kind: "group";
      items: ReviewFeedItemDto[];
    }
  | {
      kind: "review";
      item: ReviewFeedItemDto;
    };

const SCORE_ONLY_GROUP_MAX = 4;
const PHRASE_MAX_CHARS = 90;

/** Collapse consecutive score-only reviews into groups of at most four. */
export function groupReviewFeedBlocks(
  items: readonly ReviewFeedItemDto[],
): ReviewFeedBlock[] {
  const blocks: ReviewFeedBlock[] = [];
  let group: ReviewFeedItemDto[] = [];

  const flush = () => {
    if (group.length > 0) {
      blocks.push({ kind: "group", items: group });
      group = [];
    }
  };

  for (const item of items) {
    if (getReviewVariant(item) === "scoreOnly") {
      group.push(item);
      if (group.length === SCORE_ONLY_GROUP_MAX) flush();
    } else {
      flush();
      blocks.push({ kind: "review", item });
    }
  }
  flush();

  return blocks;
}

/** Items shown by the wide-screen feed index (written reviews only). */
export function getReviewFeedIndexItems(
  items: readonly ReviewFeedItemDto[],
): ReviewFeedItemDto[] {
  return items.filter((item) => getReviewVariant(item) !== "scoreOnly");
}

export function getReviewFeedIndexEntries(
  items: readonly ReviewFeedItemDto[],
  locale: string,
  t: TFunction,
) {
  const entries = getReviewFeedIndexItems(items);
  const groups: Array<{
    key: string;
    label: string;
    items: ReviewFeedItemDto[];
  }> = [];
  const usedKeys = new Set<string>();
  let previousDayKey: string | undefined;

  for (const item of entries) {
    const date = new Date(item.createdAt);
    const dayKey = Number.isNaN(date.getTime())
      ? "unknown"
      : `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const last = groups[groups.length - 1];
    if (last && previousDayKey === dayKey) {
      last.items.push(item);
      continue;
    }
    let key = dayKey;
    let suffix = 1;
    while (usedKeys.has(key)) {
      key = `${dayKey}#${suffix}`;
      suffix += 1;
    }
    usedKeys.add(key);
    previousDayKey = dayKey;
    groups.push({
      key,
      label: formatFeedDayLabel(date, locale, t),
      items: [item],
    });
  }

  return groups;
}

/** Whether consecutive score-only reviews are a grouped block or a single card. */
export function isGroupedScoreOnlyBlock(block: ReviewFeedBlock): boolean {
  return block.kind === "group" && block.items.length > 1;
}

const BLOCK_END_RE = /<\/(p|div|li|h[1-6]|blockquote)>|<br\s*\/?>/gi;
const TAG_RE = /<[^>]*>/g;
const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

function decodeEntities(value: string) {
  return value.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]+);/gi, (match, entity) => {
    if (entity.startsWith("#")) {
      const hex = entity[1]?.toLowerCase() === "x";
      const code = Number.parseInt(
        hex ? entity.slice(2) : entity.slice(1),
        hex ? 16 : 10,
      );
      if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return match;
      return String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/** Plain text of review editor HTML, without markup or extra whitespace. */
export function reviewHtmlToPlainText(html: string | null | undefined): string {
  if (!html) return "";
  const withBreaks = stripReviewCaptureMarkers(html).replace(BLOCK_END_RE, " ");
  let text: string;
  if (typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(withBreaks, "text/html");
      text = doc.body.textContent ?? "";
    } catch {
      text = decodeEntities(withBreaks.replace(TAG_RE, " "));
    }
  } else {
    text = decodeEntities(withBreaks.replace(TAG_RE, " "));
  }
  return text.replace(/\s+/g, " ").trim();
}

export function hasReviewMedia(html: string | null | undefined): boolean {
  return (
    !!html &&
    (/<(img|iframe|video)\b/i.test(html) || hasReviewCaptureMarker(html))
  );
}

export function getReviewVariant(
  item: Pick<ReviewFeedItemDto, "content"> & {
    captures?: ReviewFeedItemDto["captures"];
  },
): ReviewVariant {
  if (
    hasReviewCaptureMarker(item.content) ||
    (item.captures?.length ?? 0) > 0
  ) {
    return "text";
  }
  const text = reviewHtmlToPlainText(item.content);
  if (text.length === 0 && !hasReviewMedia(item.content)) return "scoreOnly";
  if (text.length === 0) return "text";
  return text.length <= PHRASE_MAX_CHARS ? "phrase" : "text";
}

export function getReviewDisplayText(content: string | null | undefined) {
  return reviewHtmlToPlainText(content);
}

/** Locale BCP-47 tag for `Intl`: pt* renders as pt-BR, everything else as en. */
export function getFeedLocale(language: string | undefined) {
  return language?.toLowerCase().startsWith("pt") ? "pt-BR" : "en";
}

export function formatFeedRating(value: number, language: string | undefined) {
  const locale = getFeedLocale(language);
  if (Number.isInteger(value)) return String(value);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Integer score buckets (1–5) use `Math.ceil(rating)`: bucket 4 holds 3.5 and
 * 4.0 (the `(3, 4]` range), bucket 5 holds 4.5 and 5.0, and so on. Profile
 * filters use half-star buckets instead.
 */
export function getRatingBucketRange(rating: number): [number, number] {
  return [Math.max(0.5, rating - 0.5), rating];
}

/** "3.5–4.0" / "3,5–4,0" for an integer rating bucket. */
export function formatFeedRatingRange(
  rating: number,
  language: string | undefined,
) {
  const locale = getFeedLocale(language);
  const [low, high] = getRatingBucketRange(rating);
  const format = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${format.format(low)}–${format.format(high)}`;
}

export function formatFeedScore(
  value: number | null | undefined,
  locale: string,
) {
  if (value == null || !Number.isFinite(value)) return null;
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/** "34" with the locale's group separator. */
export function formatFeedNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatFeedHours(hours: number, locale: string) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(
    hours,
  );
}

export function getRelativeReviewTime(
  dateValue: string,
  locale: string,
  t: TFunction,
) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return t("reviews.feed.time.now");
  if (diffMinutes < 60) {
    return t("reviews.feed.time.minutes", { count: diffMinutes });
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return t("reviews.feed.time.hours", { count: diffHours });
  }

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const dayDiff = Math.round(
    (startOfToday.getTime() - startOfDate.getTime()) / 86400000,
  );
  if (dayDiff === 1) return t("reviews.feed.time.yesterday");
  if (dayDiff > 1 && dayDiff < 7) {
    return t("reviews.feed.time.days", { count: dayDiff });
  }
  return formatFeedShortDate(date, locale);
}

function normalizeMonth(locale: string, month: string) {
  return locale.startsWith("pt")
    ? month.replace(/\./g, "").toLowerCase()
    : month;
}

/** "4 de dezembro" / "December 4". */
export function formatFeedShortDate(date: Date, locale: string) {
  if (Number.isNaN(date.getTime())) return "";
  const day = new Intl.DateTimeFormat(locale, { day: "numeric" }).format(date);
  const month = normalizeMonth(
    locale,
    new Intl.DateTimeFormat(locale, { month: "long" }).format(date),
  );
  return locale.startsWith("pt") ? `${day} de ${month}` : `${month} ${day}`;
}

/** Short month/year used by the shelf row ("março" / "March"). */
export function formatFeedMonth(
  dateValue: string | null | undefined,
  locale: string,
) {
  if (!dateValue) return undefined;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return undefined;
  return normalizeMonth(
    locale,
    new Intl.DateTimeFormat(locale, { month: "long" }).format(date),
  );
}

export function formatFeedDayLabel(
  dateValue: Date | string,
  locale: string,
  t: TFunction,
) {
  const date = typeof dateValue === "string" ? new Date(dateValue) : dateValue;
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const dayDiff = Math.round(
    (startOfToday.getTime() - startOfDate.getTime()) / 86400000,
  );
  if (dayDiff === 0) return t("reviews.feed.index.today");
  if (dayDiff === 1) return t("reviews.feed.index.yesterday");
  return formatFeedShortDate(date, locale);
}

export function getFocusMetaKind(variant: ReviewVariant) {
  return variant === "scoreOnly" ? "scoreOnly" : "withText";
}
