import {
  chunkReviewCaptureIds,
  MAX_REVIEW_CAPTURES_PER_BLOCK,
  stripReviewCaptureMarkersMatching,
} from "#@/components/review/captures/reviewCaptureContent";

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
): number {
  if (captureIds.length > 0) return captureIds.length;
  return hasLocalPlaceholder ? 1 : 0;
}

export function countCaptureReferences(
  blocks: readonly {
    captureIds: readonly string[];
    hasLocalPlaceholder?: boolean;
  }[],
): number {
  return blocks.reduce(
    (total, block) =>
      total +
      getReviewCaptureBlockReferenceCount(
        block.captureIds,
        block.hasLocalPlaceholder,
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

export function createUploadPlaceholderNodeJson(
  localId: string = createLocalReviewCaptureId(),
): ReviewCaptureBlockNodeJson {
  return {
    type: REVIEW_CAPTURE_NODE_NAME,
    attrs: {
      captureIds: [],
      localId,
    },
  };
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
