/**
 * Query keys of the games Explore screen (keep in sync with
 * EXPLORE_FILTER_QUERY_KEYS in packages/ui/src/components/explore/util/exploreValue.ts).
 * Shared `/explore?<key>=…` links open the games screen.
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

export const hasExploreFilterQuery = (
  query: URLSearchParams | string,
): boolean => {
  const params =
    typeof query === "string" ? new URLSearchParams(query) : query;
  return [...params.keys()].some((key) =>
    EXPLORE_FILTER_QUERY_KEY_SET.has(key),
  );
};
