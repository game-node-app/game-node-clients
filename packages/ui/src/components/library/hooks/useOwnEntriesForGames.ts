import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CollectionEntry,
  CollectionsEntriesService,
} from "@repo/wrapper/server";
import type { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";
import { useUserId } from "#@/components/auth/hooks/useUserId";

export interface UseOwnEntriesForGamesOptions {
  enabled?: boolean;
}

export type UseOwnEntriesForGamesResult = ExtendedUseQueryResult<
  CollectionEntry[],
  Error
> & {
  /** Viewer's own entry per game id (missing when the game is not owned). */
  entriesByGameId: Map<number, CollectionEntry>;
};

/**
 * Visitor status ("Na sua: Concluído") for the games on one page. One request
 * per page through `POST /v1/collections-entries/own`; ids are sorted so two
 * renders of the same page share a cache entry.
 */
export function useOwnEntriesForGames(
  gameIds: number[],
  options: UseOwnEntriesForGamesOptions = {},
): UseOwnEntriesForGamesResult {
  const queryClient = useQueryClient();
  const viewerId = useUserId();
  const sortedGameIds = useMemo(
    () => [...new Set(gameIds)].sort((a, b) => a - b),
    [gameIds],
  );
  const queryKey = [
    "collection-entries",
    "own",
    "by-game-ids",
    sortedGameIds,
    viewerId ?? null,
  ];

  const query = useQuery({
    queryKey,
    queryFn: () =>
      CollectionsEntriesService.collectionsEntriesControllerFindOwnEntriesByGameIdsV1(
        { gameIds: sortedGameIds },
      ),
    enabled:
      (options.enabled ?? true) && !!viewerId && sortedGameIds.length > 0,
  });

  const entriesByGameId = useMemo(
    () => new Map((query.data ?? []).map((entry) => [entry.gameId, entry])),
    [query.data],
  );

  return {
    ...query,
    queryKey,
    invalidate: () => queryClient.invalidateQueries({ queryKey }),
    entriesByGameId,
  };
}
