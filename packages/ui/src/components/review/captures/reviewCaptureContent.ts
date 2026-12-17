/**
 * Pure, SSR-safe helpers for the canonical review capture marker:
 *
 *   <div data-review-captures="uuid1,uuid2,uuid3"></div>
 *
 * Nothing here touches DOMParser/DOM APIs so it runs during the Next.js
 * server render, in Node tests and in the browser alike.
 */

export const REVIEW_CAPTURE_ATTR = "data-review-captures";
export const MAX_REVIEW_CAPTURES_PER_BLOCK = 3;

const MARKER_REGEX =
  /<div\b[^>]*?\sdata-review-captures\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))[^>]*?(?:\/>|>\s*<\/div\s*>|>)/gi;

function createMarkerRegex() {
  return new RegExp(MARKER_REGEX.source, "gi");
}

const ATTR_PRESENCE_REGEX = /\bdata-review-captures\s*=/i;

export interface ReviewCaptureMarkerBlock {
  ids: string[];
  raw: string;
  start: number;
  end: number;
}

export type ReviewCaptureSegment =
  | { type: "text"; html: string }
  | { type: "capture"; ids: string[]; raw: string };

function parseMarkerIds(value: string): string[] {
  return value
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, MAX_REVIEW_CAPTURES_PER_BLOCK);
}

function getMarkerAttrValue(match: RegExpMatchArray): string {
  return match[1] ?? match[2] ?? match[3] ?? "";
}

function hasMeaningfulTextHtml(html: string): boolean {
  if (/<(img|iframe|video)\b/i.test(html)) return true;
  const text = html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, "");
  return text.length > 0;
}

/** Parse every capture marker block in `content`, preserving document order. */
export function parseReviewCaptureBlocks(
  content: string | null | undefined,
): ReviewCaptureMarkerBlock[] {
  if (!content) return [];
  const blocks: ReviewCaptureMarkerBlock[] = [];
  for (const match of content.matchAll(createMarkerRegex())) {
    const raw = match[0];
    const start = match.index ?? 0;
    blocks.push({
      ids: parseMarkerIds(getMarkerAttrValue(match)),
      raw,
      start,
      end: start + raw.length,
    });
  }
  return blocks;
}

/**
 * Split review HTML into ordered text chunks and capture blocks, stripping
 * marker HTML and skipping whitespace-only chunks so no empty editor blocks are
 * rendered.
 */
export function parseReviewCaptureSegments(
  content: string | null | undefined,
): ReviewCaptureSegment[] {
  if (!content) return [];
  const segments: ReviewCaptureSegment[] = [];
  let cursor = 0;

  const pushText = (rawText: string) => {
    const html = rawText.trim();
    if (!html || !hasMeaningfulTextHtml(html)) return;
    segments.push({ type: "text", html });
  };

  for (const match of content.matchAll(createMarkerRegex())) {
    const start = match.index ?? 0;
    const raw = match[0];
    pushText(content.slice(cursor, start));
    segments.push({
      type: "capture",
      ids: parseMarkerIds(getMarkerAttrValue(match)),
      raw,
    });
    cursor = start + raw.length;
  }
  pushText(content.slice(cursor));

  return segments;
}

/** Remove every review capture marker from review HTML. */
export function stripReviewCaptureMarkers(
  content: string | null | undefined,
): string {
  if (!content) return "";
  return content.replace(createMarkerRegex(), "");
}

/** Remove capture markers selected by `shouldStrip`, keeping the rest. */
export function stripReviewCaptureMarkersMatching(
  content: string | null | undefined,
  shouldStrip: (block: ReviewCaptureMarkerBlock) => boolean,
): string {
  if (!content) return "";
  let result = "";
  let cursor = 0;
  for (const match of content.matchAll(createMarkerRegex())) {
    const raw = match[0];
    const start = match.index ?? 0;
    const block: ReviewCaptureMarkerBlock = {
      ids: parseMarkerIds(getMarkerAttrValue(match)),
      raw,
      start,
      end: start + raw.length,
    };
    result += content.slice(cursor, start);
    if (!shouldStrip(block)) result += raw;
    cursor = start + raw.length;
  }
  result += content.slice(cursor);
  return result;
}

/**
 * Drop markers that reference failed/deleted captures (or malformed empty
 * markers), e.g. while discarding failed uploads at publish time.
 */
export function stripFailedReviewCaptureMarkers(
  content: string | null | undefined,
  isAvailable: (captureId: string) => boolean,
): string {
  return stripReviewCaptureMarkersMatching(
    content,
    (block) =>
      block.ids.length === 0 || block.ids.some((id) => !isAvailable(id)),
  );
}

/** Whether the content contains a `data-review-captures` marker attribute. */
export function hasReviewCaptureMarker(
  content: string | null | undefined,
): boolean {
  return !!content && ATTR_PRESENCE_REGEX.test(content);
}

/** Alias kept for call sites that read as a presence check. */
export function containsReviewCaptureMarker(
  content: string | null | undefined,
): boolean {
  return hasReviewCaptureMarker(content);
}

/** Every capture ID referenced by markers, in document order. */
export function extractReviewCaptureIds(
  content: string | null | undefined,
): string[] {
  return parseReviewCaptureBlocks(content).flatMap((block) => block.ids);
}

export function getReviewCaptureIds(
  content: string | null | undefined,
): string[] {
  return extractReviewCaptureIds(content);
}

export function countReviewCaptureIds(
  content: string | null | undefined,
): number {
  return extractReviewCaptureIds(content).length;
}

/** Split capture IDs into marker-sized chunks of at most 3. */
export function chunkReviewCaptureIds(
  ids: readonly string[],
  size: number = MAX_REVIEW_CAPTURES_PER_BLOCK,
): string[][] {
  if (ids.length === 0) return [];
  const safeSize = Number.isFinite(size) ? Math.floor(size) : size;
  const chunkSize = Math.min(
    Math.max(1, safeSize),
    MAX_REVIEW_CAPTURES_PER_BLOCK,
  );
  const chunks: string[][] = [];
  for (let index = 0; index < ids.length; index += chunkSize) {
    chunks.push(ids.slice(index, index + chunkSize));
  }
  return chunks;
}

/** Build the canonical HTML marker for one block (1–3 IDs). */
export function createReviewCaptureMarker(ids: readonly string[]): string {
  const cleanIds = ids
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, MAX_REVIEW_CAPTURES_PER_BLOCK);
  if (cleanIds.length === 0) return "";
  return `<div data-review-captures="${cleanIds.join(",")}"></div>`;
}

/** Build markers for any number of IDs, chunking them into blocks of at most 3. */
export function createReviewCaptureMarkers(ids: readonly string[]): string {
  return chunkReviewCaptureIds(ids)
    .map((chunk) => createReviewCaptureMarker(chunk))
    .join("");
}
