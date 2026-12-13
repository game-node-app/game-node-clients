import type { QueryClient } from "@tanstack/react-query";
import { GameRepositoryService } from "@repo/wrapper/server";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import { trendingGamesOptions } from "#@/components/statistics/hooks/useTrendingGames";
import { currentAwardsEventOptions } from "#@/components/awards/hooks/useCurrentAwardsEvent";
import { awardEventCategoriesOptions } from "#@/components/awards/hooks/useAwardEventCategories";
import { currentRecapWindowOptions } from "#@/components/recap/hooks/useCurrentRecapWindow";
import { CONSOLE_GAME_RELATIONS } from "#@/theme/experiences/console/ConsoleGameRow";

/**
 * Prefetches the public above-the-fold data for `/home` (the trending hero
 * games and seasonal events) into `queryClient` so SSR renders the hero art,
 * tiles, and events strip on the first HTML response with no client waterfall
 * or layout shift.
 */
export async function prefetchHomeHero(queryClient: QueryClient) {
  const trendingPromise = (async () => {
    const trending = await queryClient.fetchQuery(
      trendingGamesOptions({
        ...DEFAULT_SEARCH_TRENDING_GAMES_DTO,
        limit: 10,
      }),
    );
    const gameIds = trending.items
      .map((item) => item.sourceId)
      .filter((id): id is number => typeof id === "number");
    if (gameIds.length === 0) return;
    await queryClient.prefetchQuery({
      queryKey: ["game", "all", gameIds, CONSOLE_GAME_RELATIONS],
      queryFn: () =>
        GameRepositoryService.gameRepositoryControllerFindAllByIdsV1({
          gameIds,
          relations: CONSOLE_GAME_RELATIONS,
        }),
    });
  })();

  const awardsPromise = (async () => {
    const event = await queryClient.fetchQuery(currentAwardsEventOptions());
    if (event?.phase === "voting") {
      await queryClient.prefetchQuery(awardEventCategoriesOptions(event.id));
    }
  })();

  const recapPromise = queryClient.prefetchQuery(currentRecapWindowOptions());

  await Promise.allSettled([trendingPromise, awardsPromise, recapPromise]);
}
