import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

export interface UseCaptureOptions {
  enabled?: boolean;
  /**
   * Copy the caller already has (e.g. from a list), used until the detail
   * query has its own data so no extra request is needed to render.
   */
  initialData?: CaptureResponseDto;
}

/** A single capture, as the viewer is allowed to see it (spoiler state included). */
export function useCapture(
  captureId: string | null | undefined,
  options: UseCaptureOptions = {},
): ExtendedUseQueryResult<CaptureResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.detail(captureId, viewerId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        CapturesService.capturesControllerFindOneByIdV1(captureId!),
      enabled: (options.enabled ?? true) && !!captureId,
      initialData: options.initialData,
    }),
    queryKey,
    invalidate,
  };
}
