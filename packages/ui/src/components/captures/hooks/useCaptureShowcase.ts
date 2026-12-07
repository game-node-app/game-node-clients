import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CaptureShowcaseResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

export interface UseCaptureShowcaseOptions {
  enabled?: boolean;
}

/** Showcase layout, slots and cover used by the profile header and W3 editor. */
export function useCaptureShowcase(
  userId: string | null | undefined,
  options: UseCaptureShowcaseOptions = {},
): ExtendedUseQueryResult<CaptureShowcaseResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.showcase(userId, viewerId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        CapturesService.capturesShowcaseControllerGetShowcaseV1(userId!),
      enabled: (options.enabled ?? true) && !!userId,
    }),
    queryKey,
    invalidate,
  };
}
