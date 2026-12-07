import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserCapturesSummaryResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

export interface UseUserCapturesSummaryOptions {
  enabled?: boolean;
}

/** Gallery aggregate: totals, palette, favorite moments and games breakdown. */
export function useUserCapturesSummary(
  userId: string | null | undefined,
  options: UseUserCapturesSummaryOptions = {},
): ExtendedUseQueryResult<UserCapturesSummaryResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.userSummary(userId, viewerId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        CapturesService.capturesControllerGetUserSummaryV1(userId!),
      enabled: (options.enabled ?? true) && !!userId,
    }),
    queryKey,
    invalidate,
  };
}
