import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { PaginatedCapturesResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseInfiniteQueryResult } from "#@/util";
import type {
  CaptureMomentFilter,
  CaptureSortValue,
} from "../util/captureConstants";
import { CAPTURE_PAGE_SIZE, capturesKeys } from "./captureQueryKeys";

export interface UseUserCapturesParams {
  /** Owner of the gallery; `null`/`undefined` keeps the query disabled. */
  userId: string | null | undefined;
  gameId?: number | null;
  moment?: CaptureMomentFilter | null;
  albumId?: string | null;
  /** Leaves out the captures already in this album (the album picker). */
  excludeAlbumId?: string | null;
  search?: string | null;
  sort?: CaptureSortValue;
  limit?: number;
  enabled?: boolean;
}

/**
 * Keyset-paginated captures of one profile. The viewer id belongs to the key
 * because likes, saves and spoiler reveals are viewer-specific.
 */
export function useUserCaptures({
  userId,
  gameId,
  moment,
  albumId,
  excludeAlbumId,
  search,
  sort = "newest",
  limit = CAPTURE_PAGE_SIZE,
  enabled = true,
}: UseUserCapturesParams): ExtendedUseInfiniteQueryResult<PaginatedCapturesResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const trimmedSearch = search?.trim() || undefined;
  const queryKey = capturesKeys.userList(userId, viewerId, {
    gameId,
    moment,
    albumId,
    excludeAlbumId,
    search,
    sort,
    limit,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) =>
        CapturesService.capturesControllerFindAllForUserV1(
          userId!,
          gameId ?? undefined,
          moment && moment !== "all" ? moment : undefined,
          albumId ?? undefined,
          trimmedSearch,
          sort,
          pageParam ?? undefined,
          undefined,
          limit,
          excludeAlbumId ?? undefined,
        ),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) =>
        lastPage.hasNextPage && lastPage.nextCursor
          ? lastPage.nextCursor
          : undefined,
      enabled: enabled && !!userId,
    }),
    queryKey,
    invalidate,
  };
}
