import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  CollectionEntryListItemDto,
  CollectionsEntriesService,
} from "@repo/wrapper/server";
import { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";

/** Sorted, unique list of the game ids the request depends on. */
function normalizeGameIds(gameIds: number[]) {
  return Array.from(new Set(gameIds)).sort((a, b) => a - b);
}

export function getLibraryEntriesByGameIdsKey(
  userId: string | undefined,
  gameIds: number[],
): unknown[] {
  return ["library", "entries-by-games", userId, normalizeGameIds(gameIds)];
}

export type UseLibraryEntriesByGameIdsResult = ExtendedUseQueryResult<
  CollectionEntryListItemDto[]
> & {
  /**
   * Entries of the owner's library indexed by game id. Games outside the
   * library are simply absent, so a lookup answers `undefined`.
   */
  entriesByGameId: Map<number, CollectionEntryListItemDto>;
};

/**
 * Reads the owner's library entries for a batch of games (DLCs, expansions
 * and comparison rows) in one `POST /v1/collections-entries/library/{userId}/games`.
 */
export function useLibraryEntriesByGameIds(
  userId: string | undefined,
  gameIds: number[],
): UseLibraryEntriesByGameIdsResult {
  const queryClient = useQueryClient();
  const sortedUniqueGameIds = normalizeGameIds(gameIds);
  const queryKey = getLibraryEntriesByGameIdsKey(userId, sortedUniqueGameIds);

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: ["library", "entries-by-games", userId],
    });
  };

  const query = useQuery<CollectionEntryListItemDto[], ApiError>({
    queryKey,
    queryFn: () =>
      CollectionsEntriesService.collectionsEntriesControllerFindLibraryEntriesByGameIdsV1(
        userId!,
        { gameIds: sortedUniqueGameIds },
      ),
    enabled: !!userId && sortedUniqueGameIds.length > 0,
  });

  const entriesByGameId = new Map<number, CollectionEntryListItemDto>();
  for (const entry of query.data ?? []) {
    entriesByGameId.set(entry.gameId, entry);
  }

  return {
    ...query,
    queryKey,
    invalidate,
    entriesByGameId,
  };
}
