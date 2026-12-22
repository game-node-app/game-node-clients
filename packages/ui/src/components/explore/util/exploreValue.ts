import {
  GameRankingCriteriaDto,
  StatisticsRankingsRequestDto,
} from "@repo/wrapper/server";
import type { InfiniteQueryTrendingGamesDto } from "#@/components/statistics/hooks/useInfiniteTrendingGames";

/** What the Explore screen is showing. Each app decides where it is stored. */
export interface ExploreViewValue {
  period: StatisticsRankingsRequestDto.period;
  /**
   * `undefined` shows the category shelves; an object, even an empty one (the
   * overall ranking), shows the paginated ranking filtered by it.
   */
  criteria?: GameRankingCriteriaDto;
}

/**
 * Query keys that belong to the games Explore screen (website filters, the
 * selected period and the ranking view). Legacy `/explore?<key>=…` URLs and
 * mobile deep links with one of these keys open `/explore/games`.
 * `playerPerspectives` is kept for old tag links even though the screen does
 * not parse it.
 */
export const EXPLORE_FILTER_QUERY_KEYS = [
  "ids",
  "status",
  "category",
  "themes",
  "gameModes",
  "platforms",
  "genres",
  "playerPerspectives",
  "period",
  "view",
] as const;

const EXPLORE_FILTER_QUERY_KEY_SET = new Set<string>(EXPLORE_FILTER_QUERY_KEYS);

/** Whether a parsed query or `URLSearchParams` carries any Explore filter key. */
export const hasExploreFilterQuery = (
  query: URLSearchParams | Record<string, unknown>,
): boolean => {
  if (query instanceof URLSearchParams) {
    return [...query.keys()].some((key) =>
      EXPLORE_FILTER_QUERY_KEY_SET.has(key),
    );
  }
  return Object.keys(query).some((key) =>
    EXPLORE_FILTER_QUERY_KEY_SET.has(key),
  );
};

/**
 * Games per ranking page. The API accepts at most 100, and 96 fills whole rows
 * in every ranking grid (4, 6 and 8 columns) so fewer "load more" rounds are
 * needed to keep scrolling.
 */
export const EXPLORE_RESULT_LIMIT = 96;

/**
 * Request of the paginated ranking. An empty `criteria` is left out entirely, so
 * the key stays JSON-serializable for SSR dehydration.
 */
export const getExploreRankingDto = ({
  period,
  criteria,
}: ExploreViewValue): InfiniteQueryTrendingGamesDto => ({
  period,
  limit: EXPLORE_RESULT_LIMIT,
  ...(criteria && Object.keys(criteria).length > 0 && { criteria }),
});

/**
 * Applies a genre chip: it replaces the selected genres and keeps the other
 * filters. Choosing "All" with nothing else selected goes back to the shelves.
 */
export const selectExploreGenre = (
  value: ExploreViewValue,
  genreId: number | undefined,
): ExploreViewValue => {
  const others: GameRankingCriteriaDto = { ...value.criteria };
  delete others.genres;
  if (genreId !== undefined) {
    return { ...value, criteria: { ...others, genres: [genreId] } };
  }
  return {
    period: value.period,
    ...(Object.keys(others).length > 0 && { criteria: others }),
  };
};
