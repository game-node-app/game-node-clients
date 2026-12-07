import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CaptureAlbumDetailDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";
import { capturesKeys } from "./captureQueryKeys";

export interface UseCaptureAlbumOptions {
  enabled?: boolean;
}

/** One narrated album, including its ordered chapters and capture payloads. */
export function useCaptureAlbum(
  albumId: string | null | undefined,
  options: UseCaptureAlbumOptions = {},
): ExtendedUseQueryResult<CaptureAlbumDetailDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.albumDetail(albumId, viewerId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        CapturesService.capturesAlbumsControllerGetAlbumDetailV1(albumId!),
      enabled: (options.enabled ?? true) && !!albumId,
    }),
    queryKey,
    invalidate,
  };
}
