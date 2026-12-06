import {
  Game,
  GameRepositoryFindAllDto,
  GameRepositoryService,
} from "@repo/wrapper/server";
import { QueryClient, useQueries, useQueryClient } from "@tanstack/react-query";
import { GameCoverArg } from "#@/components/game/util/gameCoverRequest";
import { useGameCoverRequest } from "#@/components/game/hooks/useGameCoverRequest";

export interface GamesByPagesResult {
  /** Every page's games, in page and id order; `undefined` until the first page loads. */
  data: Game[] | undefined;
  isFetching: boolean;
  isLoading: boolean;
  isError: boolean;
}

/**
 * A page's games assembled from other `["game", "all", ids, ...]` reads with the same relations
 * and cover context, so a re-sorted or re-filtered list shows the games it already has while its
 * new pages load. `undefined` unless every id is found.
 */
function gamesFromCache(
  queryClient: QueryClient,
  gameIds: number[],
  keyTail: string,
): Game[] | undefined {
  const missing = new Set(gameIds);
  const found = new Map<number, Game>();
  for (const query of queryClient
    .getQueryCache()
    .findAll({ queryKey: ["game", "all"] })) {
    const data = query.state.data;
    if (!Array.isArray(data)) continue;
    if (JSON.stringify(query.queryKey.slice(3)) !== keyTail) continue;
    for (const game of data as Game[]) {
      if (!missing.delete(game.id)) continue;
      found.set(game.id, game);
    }
    if (missing.size === 0) break;
  }
  if (missing.size > 0) return undefined;
  return gameIds.map((id) => found.get(id)!);
}

/**
 * Games for an infinite list of ids (trending rankings), one request per page.
 *
 * `useGames` with every loaded id re-requested all previous pages whenever a
 * page was added (20, 40, 60... games) and missed the server cache each time.
 * Each page here keeps the same key `useGames` would use for its ids, so SSR
 * prefetches of the first page are reused.
 */
export function useGamesByPages(
  pages: number[][] | undefined,
  relations: GameRepositoryFindAllDto["relations"],
  cover?: GameCoverArg,
): GamesByPagesResult {
  const queryClient = useQueryClient();
  const { fields, keyPart } = useGameCoverRequest(!!relations?.cover, cover);

  return useQueries({
    queries: (pages ?? []).map((gameIds) => {
      const defaultQueryKey = ["game", "all", gameIds, relations];
      const queryKey = keyPart
        ? [...defaultQueryKey, { coverContext: keyPart }]
        : defaultQueryKey;
      return {
        queryKey,
        placeholderData: () =>
          gamesFromCache(
            queryClient,
            gameIds,
            JSON.stringify(queryKey.slice(3)),
          ),
        queryFn: () =>
          gameIds.length === 0
            ? []
            : GameRepositoryService.gameRepositoryControllerFindAllByIdsV1({
                gameIds,
                relations,
                ...(keyPart ? fields : {}),
              }),
      };
    }),
    combine: (results) => {
      const loaded = results.filter((result) => result.data !== undefined);
      return {
        data:
          pages === undefined || (results.length > 0 && loaded.length === 0)
            ? undefined
            : loaded.flatMap((result) => result.data!),
        isFetching: results.some((result) => result.isFetching),
        isLoading: results.some((result) => result.isLoading),
        isError: results.some((result) => result.isError),
      };
    },
  });
}
