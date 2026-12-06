import { useMemo } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  CollectionEntry,
  CollectionsEntriesService,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { LIBRARY_ENTRIES_DEFAULT_LIMIT } from "#@/components/library/api/libraryApi";

export interface UseOwnEntriesForGamesOptions {
  enabled?: boolean;
}

export interface UseOwnEntriesForGamesResult {
  data: CollectionEntry[] | undefined;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  /** Prefix shared by every page's key. */
  queryKey: unknown[];
  invalidate: () => Promise<void>;
  /** Viewer's own entry per game id (missing when the game is not owned). */
  entriesByGameId: Map<number, CollectionEntry>;
}

/**
 * Visitor status ("Na sua: Concluído") for the listed games, one
 * `POST /v1/collections-entries/own` request per page of ids. Ids are sorted
 * within each page so two renders of the same page share a cache entry, and
 * pages already read keep their key when more are loaded (a single read of
 * every loaded id re-requested all of them on each page).
 */
export function useOwnEntriesForGames(
  gameIds: number[],
  options: UseOwnEntriesForGamesOptions = {},
): UseOwnEntriesForGamesResult {
  const queryClient = useQueryClient();
  const viewerId = useUserId();
  const pages = useMemo(() => {
    const chunks: number[][] = [];
    for (let i = 0; i < gameIds.length; i += LIBRARY_ENTRIES_DEFAULT_LIMIT) {
      chunks.push(
        [...new Set(gameIds.slice(i, i + LIBRARY_ENTRIES_DEFAULT_LIMIT))].sort(
          (a, b) => a - b,
        ),
      );
    }
    return chunks;
  }, [gameIds]);
  const queryKey = ["collection-entries", "own", "by-game-ids"];
  const enabled = (options.enabled ?? true) && !!viewerId;

  const result = useQueries({
    queries: pages.map((ids) => ({
      queryKey: [...queryKey, ids, viewerId ?? null],
      queryFn: () =>
        CollectionsEntriesService.collectionsEntriesControllerFindOwnEntriesByGameIdsV1(
          { gameIds: ids },
        ),
      enabled,
    })),
    combine: (results) => {
      const loaded = results.filter((page) => page.data !== undefined);
      return {
        data:
          loaded.length === 0
            ? undefined
            : loaded.flatMap((page) => page.data!),
        isLoading: results.some((page) => page.isLoading),
        isSuccess:
          results.length > 0 && results.every((page) => page.isSuccess),
        isError: results.some((page) => page.isError),
      };
    },
  });

  const entriesByGameId = useMemo(
    () => new Map((result.data ?? []).map((entry) => [entry.gameId, entry])),
    [result.data],
  );

  return {
    ...result,
    queryKey,
    invalidate: () => queryClient.invalidateQueries({ queryKey }),
    entriesByGameId,
  };
}
