/** Interval used while a review references a capture still processing. */
export const REVIEW_CAPTURE_POLL_INTERVAL_MS = 2000;

/**
 * Maximum number of query updates (successful or failed) spent polling one
 * processing set. A capture normally becomes ready or failed within seconds;
 * the cap is a safety net so a stuck status never polls forever.
 */
export const REVIEW_CAPTURE_MAX_POLL_UPDATES = 60;

export interface ReviewCaptureStatusCarrier {
  captureStatuses?:
    | readonly {
        id: string;
        processingStatus: string;
      }[]
    | null;
}

type StatusEntries =
  | readonly (ReviewCaptureStatusCarrier | null | undefined)[]
  | undefined;

interface PollableQuery {
  state: {
    dataUpdateCount: number;
    errorUpdateCount: number;
  };
}

const pollStates = new WeakMap<
  object,
  { signature: string; startUpdateCount: number }
>();

/** Stable key for the ids currently `processing` in a set of review-like objects. */
export function getProcessingReviewCaptureSignature(
  entries: StatusEntries,
): string {
  if (!entries || entries.length === 0) return "";
  const ids = new Set<string>();
  for (const entry of entries) {
    if (!entry) continue;
    for (const status of entry.captureStatuses ?? []) {
      if (status.processingStatus === "processing") ids.add(status.id);
    }
  }
  if (ids.size === 0) return "";
  return Array.from(ids).sort().join(",");
}

/**
 * `refetchInterval` helper for review/feed queries: polls every 2s while any
 * visible capture is processing, and stops when it becomes ready, fails,
 * disappears, or the bounded update budget is spent.
 */
export function getReviewCaptureRefetchInterval(
  query: PollableQuery,
  entries: StatusEntries,
): number | false {
  const signature = getProcessingReviewCaptureSignature(entries);
  if (!signature) {
    pollStates.delete(query);
    return false;
  }
  const updateCount =
    query.state.dataUpdateCount + query.state.errorUpdateCount;
  const current = pollStates.get(query);
  if (!current || current.signature !== signature) {
    pollStates.set(query, { signature, startUpdateCount: updateCount });
    return REVIEW_CAPTURE_POLL_INTERVAL_MS;
  }
  if (
    updateCount - current.startUpdateCount >=
    REVIEW_CAPTURE_MAX_POLL_UPDATES
  ) {
    return false;
  }
  return REVIEW_CAPTURE_POLL_INTERVAL_MS;
}
