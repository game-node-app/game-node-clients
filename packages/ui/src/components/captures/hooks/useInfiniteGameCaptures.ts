import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { PaginatedCapturesResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseInfiniteQueryResult } from "#@/util";
import type {
  CaptureGameSortValue,
  CaptureMomentFilter,
} from "../util/captureConstants";
import { CAPTURE_GAME_PAGE_SIZE, capturesKeys } from "./captureQueryKeys";

export interface UseInfiniteGameCapturesParams {
  gameId: number | null | undefined;
  moment?: CaptureMomentFilter | null;
  /** Defaults to the game page's `trending` ordering. */
  sort?: CaptureGameSortValue;
  limit?: number;
  enabled?: boolean;
}

/**
 * Community gallery of one game. `trending` pages by offset (the server
 * returns no cursor for it), while `newest` and `most_liked` page with the
 * keyset cursor returned in `nextCursor`, exactly like the profile gallery.
 */
export function useInfiniteGameCaptures({
  gameId,
  moment,
  sort = "trending",
  limit = CAPTURE_GAME_PAGE_SIZE,
  enabled = true,
}: UseInfiniteGameCapturesParams): ExtendedUseInfiniteQueryResult<PaginatedCapturesResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = capturesKeys.gameList(gameId, viewerId, {
    moment,
    sort,
    limit,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) => {
        const cursor =
          sort !== "trending" && typeof pageParam === "string"
            ? pageParam
            : undefined;
        const offset =
          sort === "trending" && typeof pageParam === "number"
            ? pageParam
            : undefined;

        return CapturesService.capturesControllerFindAllForGameV1(
          gameId!,
          moment && moment !== "all" ? moment : undefined,
          sort,
          cursor,
          offset,
          limit,
        );
      },
      initialPageParam: (sort === "trending" ? 0 : null) as
        | string
        | number
        | null,
      getNextPageParam: (lastPage, _allPages, lastPageParam) => {
        if (!lastPage.hasNextPage || lastPage.data.length === 0) {
          return undefined;
        }

        if (sort === "trending") {
          const currentOffset =
            typeof lastPageParam === "number" ? lastPageParam : 0;

          return currentOffset + lastPage.data.length;
        }

        return lastPage.nextCursor ?? undefined;
      },
      enabled:
        enabled && gameId != null && Number.isSafeInteger(gameId) && gameId > 0,
    }),
    queryKey,
    invalidate,
  };
}
