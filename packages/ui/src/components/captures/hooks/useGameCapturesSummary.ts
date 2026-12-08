import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { GameCapturesSummaryResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

export interface UseGameCapturesSummaryOptions {
  enabled?: boolean;
}

/**
 * Header statistics of one game's community gallery: total visible captures,
 * how many the viewer sees blurred, the viewer's playtime and the moment
 * breakdown. Viewer-specific, so the key includes the viewer id.
 */
export function useGameCapturesSummary(
  gameId: number | null | undefined,
  options: UseGameCapturesSummaryOptions = {},
): ExtendedUseQueryResult<GameCapturesSummaryResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.gameSummary(gameId, viewerId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        CapturesService.capturesControllerGetGameSummaryV1(gameId!),
      enabled:
        (options.enabled ?? true) &&
        gameId != null &&
        Number.isSafeInteger(gameId) &&
        gameId > 0,
    }),
    queryKey,
    invalidate,
  };
}
