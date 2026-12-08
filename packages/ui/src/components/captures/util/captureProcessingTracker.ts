/**
 * Captures the upload queue accepted but has not announced as ready yet.
 *
 * The upload modal and the profile gallery are different routes: by the time
 * the gallery banner mounts, the server may already have processed part of the
 * batch, and the status endpoint only lists what is still processing. Counting
 * only what the banner saw would announce fewer captures than were uploaded
 * (for example "13 uploaded" and then "8 ready"). Recording every accepted id
 * here keeps the batch count correct across the navigation.
 *
 * The store is per browser session and keyed by user; it is dropped on reload.
 */
const TRACKED_CAPTURE_TTL_MS = 15 * 60_000;

const acceptedByUser = new Map<string, Map<string, number>>();

function prune(accepted: Map<string, number>, now: number) {
  for (const [captureId, acceptedAt] of accepted) {
    if (now - acceptedAt > TRACKED_CAPTURE_TTL_MS) accepted.delete(captureId);
  }
}

/** Records captures the server accepted during a publish action. */
export function trackAcceptedCaptureIds(
  userId: string | null | undefined,
  captureIds: readonly string[],
  acceptedAt = Date.now(),
) {
  if (!userId || captureIds.length === 0) return;

  let accepted = acceptedByUser.get(userId);

  if (!accepted) {
    accepted = new Map();
    acceptedByUser.set(userId, accepted);
  }

  prune(accepted, acceptedAt);

  for (const captureId of captureIds) accepted.set(captureId, acceptedAt);
}

/**
 * Tracked captures a status response can have seen as finished.
 *
 * A response whose request started before (or in the same millisecond as) an
 * accept may not list that capture yet, so it stays tracked for the next
 * drain. This is the same guard the upload queue uses to mark rows as
 * published.
 */
export function getTrackedCaptureIdsSeenBy(
  userId: string | null | undefined,
  requestStartedAt: number,
): string[] {
  if (!userId) return [];

  const accepted = acceptedByUser.get(userId);

  if (!accepted) return [];

  prune(accepted, requestStartedAt);

  const seen: string[] = [];

  for (const [captureId, acceptedAt] of accepted) {
    if (acceptedAt < requestStartedAt) seen.push(captureId);
  }

  return seen;
}

/** Forgets captures that were counted (ready or failed) or dropped silently. */
export function settleTrackedCaptureIds(
  userId: string | null | undefined,
  captureIds: readonly string[],
) {
  if (!userId || captureIds.length === 0) return;

  const accepted = acceptedByUser.get(userId);

  if (!accepted) return;

  for (const captureId of captureIds) accepted.delete(captureId);

  if (accepted.size === 0) acceptedByUser.delete(userId);
}
