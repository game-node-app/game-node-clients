import {
  chunkReviewCaptureIds,
  MAX_REVIEW_CAPTURES_PER_BLOCK,
  stripReviewCaptureMarkersMatching,
} from "#@/components/review/captures/reviewCaptureContentModel";

export const REVIEW_CAPTURE_NODE_NAME = "reviewCaptureBlock";
export const REVIEW_CAPTURE_HTML_ATTR = "data-review-captures";
export const MAX_REVIEW_CAPTURE_REFERENCES = 10;

export interface ReviewCaptureBlockSnapshot {
  localId: string | null;
  captureIds: string[];
  pos: number;
}

export interface ReviewCaptureBlockNodeJson {
  type: typeof REVIEW_CAPTURE_NODE_NAME;
  attrs: {
    captureIds: string[];
    uploadIds: string[];
    localId: string;
  };
}

/** Normalize a stored/editor id list (1–3 ids, trimmed, no duplicates). */
export function normalizeCaptureIds(value: unknown): string[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  const ids: string[] = [];
  for (const entry of values) {
    if (typeof entry !== "string") continue;
    const id = entry.trim();
    if (!id || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length >= MAX_REVIEW_CAPTURES_PER_BLOCK) break;
  }
  return ids;
}

export function parseCaptureIdsAttribute(
  value: string | null | undefined,
): string[] {
  return normalizeCaptureIds(value ?? "");
}

/** Normalize the local upload slots of a block node (1–3 ids, no duplicates). */
export function normalizeUploadIds(value: unknown): string[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  const ids: string[] = [];
  for (const entry of values) {
    if (typeof entry !== "string") continue;
    const id = entry.trim();
    if (!id || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length >= MAX_REVIEW_CAPTURES_PER_BLOCK) break;
  }
  return ids;
}

export function createLocalReviewCaptureId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `review-capture-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function getReviewCaptureBlockReferenceCount(
  captureIds: readonly string[],
  hasLocalPlaceholder = false,
  uploadIds: readonly string[] = [],
): number {
  if (captureIds.length > 0) return captureIds.length;
  if (uploadIds.length > 0) return uploadIds.length;
  return hasLocalPlaceholder ? 1 : 0;
}

export function countCaptureReferences(
  blocks: readonly {
    captureIds: readonly string[];
    hasLocalPlaceholder?: boolean;
    uploadIds?: readonly string[];
  }[],
): number {
  return blocks.reduce(
    (total, block) =>
      total +
      getReviewCaptureBlockReferenceCount(
        block.captureIds,
        block.hasLocalPlaceholder,
        block.uploadIds,
      ),
    0,
  );
}

export function chunkCaptureSelection(
  captureIds: readonly string[],
): string[][] {
  return chunkReviewCaptureIds(captureIds);
}

export function createCaptureBlockNodeJson(
  captureIds: readonly string[],
  localId: string = createLocalReviewCaptureId(),
): ReviewCaptureBlockNodeJson {
  return {
    type: REVIEW_CAPTURE_NODE_NAME,
    attrs: {
      captureIds: normalizeCaptureIds(captureIds),
      uploadIds: [],
      localId,
    },
  };
}

export function createCaptureBlockNodesJson(
  captureIds: readonly string[],
): ReviewCaptureBlockNodeJson[] {
  return chunkCaptureSelection(captureIds).map((chunk) =>
    createCaptureBlockNodeJson(chunk),
  );
}

/**
 * One visible capture block holding 1–3 pending upload slots. The block keeps
 * the same 1/2/3-tile grid as existing captures and resolves its ordered
 * `uploadIds` to `captureIds` only when publishing.
 */
export function createUploadBlockNodeJson(
  uploadIds: readonly string[],
  localId: string = createLocalReviewCaptureId(),
): ReviewCaptureBlockNodeJson {
  return {
    type: REVIEW_CAPTURE_NODE_NAME,
    attrs: {
      captureIds: [],
      uploadIds: normalizeUploadIds(uploadIds),
      localId,
    },
  };
}

export function createUploadBlockNodesJson(
  uploadIds: readonly string[],
): ReviewCaptureBlockNodeJson[] {
  return chunkReviewCaptureIds(uploadIds).map((chunk, index) =>
    createUploadBlockNodeJson(
      chunk,
      // Keep the first upload id as the block identity when possible.
      chunk[0] ?? `upload-${index}`,
    ),
  );
}

export function createUploadPlaceholderNodeJson(
  localId: string = createLocalReviewCaptureId(),
): ReviewCaptureBlockNodeJson {
  return createUploadBlockNodeJson([localId], localId);
}

/**
 * Remove markers that cannot be published: empty placeholder markers, markers
 * referencing a failed/excluded capture, and malformed blocks. Canonical
 * markers for ready, processing and deleted-existing ids stay unchanged.
 */
export function stripFailedCaptureMarkersFromHtml(
  html: string,
  excludedIds: ReadonlySet<string> = new Set(),
): string {
  return stripReviewCaptureMarkersMatching(
    html,
    (block) =>
      block.ids.length === 0 || block.ids.some((id) => excludedIds.has(id)),
  );
}

/** Final publish HTML: remove local/empty markers and failed capture ids. */
export function stripEditorCapturePlaceholders(
  html: string,
  excludedIds: ReadonlySet<string> = new Set(),
): string {
  return stripFailedCaptureMarkersFromHtml(html, excludedIds);
}
