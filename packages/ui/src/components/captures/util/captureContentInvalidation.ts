import type { QueryClient } from "@tanstack/react-query";
import { invalidateCaptureContentQueries } from "../hooks/captureQueryKeys";

/**
 * Minimum spacing of the content invalidations while a batch of captures is
 * processed in the background. Every finished capture changes the gallery, the
 * Journal and the quota, but refetching them per capture would repeat the same
 * requests dozens of times.
 */
export const CAPTURE_CONTENT_INVALIDATION_INTERVAL_MS = 5000;

export interface CaptureContentInvalidationThrottle {
  /** Runs now on the leading edge, then at most once per interval. */
  request: () => void;
  /** Runs a pending trailing invalidation immediately; no-op otherwise. */
  flushPending: () => void;
  /** Cancels a scheduled trailing run and invalidates immediately. */
  flush: () => void;
  /** Drops the scheduled trailing run without invalidating. */
  dispose: () => void;
}

/**
 * Leading + trailing throttle around `invalidateCaptureContentQueries`. The
 * captures prefix also covers the quota and processing-status queries, so a
 * single invalidation refreshes the gallery, the Journal and the quota bar.
 */
export function createCaptureContentInvalidationThrottle(
  queryClient: QueryClient,
  intervalMs = CAPTURE_CONTENT_INVALIDATION_INTERVAL_MS,
): CaptureContentInvalidationThrottle {
  let lastRunAt = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const run = () => {
    lastRunAt = Date.now();
    invalidateCaptureContentQueries(queryClient);
  };

  const clearTimer = () => {
    if (timer != null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return {
    request: () => {
      const elapsed = Date.now() - lastRunAt;

      if (elapsed >= intervalMs) {
        run();
        return;
      }

      if (timer != null) return;

      timer = setTimeout(() => {
        timer = null;
        run();
      }, intervalMs - elapsed);
    },
    flushPending: () => {
      if (timer == null) return;

      clearTimer();
      run();
    },
    flush: () => {
      clearTimer();
      run();
    },
    dispose: clearTimer,
  };
}
