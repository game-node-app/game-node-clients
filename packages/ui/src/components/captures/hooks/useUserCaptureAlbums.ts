import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CaptureAlbumSummaryDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

export interface UseUserCaptureAlbumsOptions {
  enabled?: boolean;
}

/** Narrated albums listed on the gallery page. */
export function useUserCaptureAlbums(
  userId: string | null | undefined,
  options: UseUserCaptureAlbumsOptions = {},
): ExtendedUseQueryResult<CaptureAlbumSummaryDto[]> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.albums(userId, viewerId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        CapturesService.capturesAlbumsControllerListUserAlbumsV1(userId!),
      enabled: (options.enabled ?? true) && !!userId,
    }),
    queryKey,
    invalidate,
  };
}
