import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CaptureQuotaResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

export interface UseCaptureQuotaOptions {
  enabled?: boolean;
}

/**
 * Storage quota of the signed-in user. The endpoint reads the session, so the
 * query stays disabled while signed out and the key is scoped to the user.
 */
export function useCaptureQuota(
  options: UseCaptureQuotaOptions = {},
): ExtendedUseQueryResult<CaptureQuotaResponseDto> {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.quota(userId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: () => CapturesService.capturesControllerGetQuotaV1(),
      enabled: (options.enabled ?? true) && !!userId,
    }),
    queryKey,
    invalidate,
  };
}
