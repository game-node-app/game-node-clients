import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CaptureProcessingStatusResponseDto } from "@repo/wrapper/server";
import { ApiError, CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

/** Interval of the background-processing poll while work is in flight. */
export const CAPTURE_PROCESSING_POLL_INTERVAL_MS = 2000;

export interface UseCaptureProcessingStatusOptions {
  enabled?: boolean;
  /**
   * Keeps polling even when the last response said nothing is processing. The
   * upload queue sets it while the server has accepted captures it has not
   * seen in a response yet; the gallery banner does not need it.
   */
  active?: boolean;
}

/**
 * One response plus the client clock when its request started. A capture
 * accepted after a request started may not be listed in it, so the queue only
 * treats a missing id as "ready" when the request started after the accept.
 */
export interface CaptureProcessingStatusSnapshot {
  status: CaptureProcessingStatusResponseDto;
  requestStartedAt: number;
}

export type CaptureProcessingStatusQueryResult =
  ExtendedUseQueryResult<CaptureProcessingStatusResponseDto> & {
    snapshot: CaptureProcessingStatusSnapshot | undefined;
  };

/**
 * Owner-only status of the captures the server is still processing (or failed
 * to process). The upload endpoint is now asynchronous, so surfaces read this
 * to know when accepted captures actually appear in the lists.
 *
 * Polls every 2 s only while the server reports `processingCount > 0` or the
 * caller explicitly asks for `active`, so an idle gallery makes no requests.
 */
export function useCaptureProcessingStatus(
  options: UseCaptureProcessingStatusOptions = {},
): CaptureProcessingStatusQueryResult {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.processing(userId);
  const active = options.active ?? false;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  const query = useQuery<CaptureProcessingStatusSnapshot, ApiError>({
    queryKey,
    queryFn: () => {
      const requestStartedAt = Date.now();

      return CapturesService.capturesControllerGetProcessingStatusV1().then(
        (status) => ({ status, requestStartedAt }),
      );
    },
    enabled: (options.enabled ?? true) && !!userId,
    refetchInterval: (query) => {
      if (active) return CAPTURE_PROCESSING_POLL_INTERVAL_MS;

      const processingCount = query.state.data?.status.processingCount ?? 0;

      return processingCount > 0 ? CAPTURE_PROCESSING_POLL_INTERVAL_MS : false;
    },
    refetchIntervalInBackground: false,
  });

  return {
    ...query,
    data: query.data?.status,
    snapshot: query.data,
    queryKey,
    invalidate,
  } as unknown as CaptureProcessingStatusQueryResult;
}
