import { ParsedUrlQuery } from "querystring";
import {
  Game,
  GameRankingCriteriaDto,
  StatisticsRankingsRequestDto,
} from "@repo/wrapper/server";
import {
  hasExploreFilterQuery,
  type ExploreViewValue,
} from "@repo/ui";
type period = StatisticsRankingsRequestDto.period;
const period = StatisticsRankingsRequestDto.period;

export const DEFAULT_EXPLORE_SCREEN_PERIOD = period.MONTH;

/** `?view=ranking` opens the overall ranking, which has no criteria to show. */
const RANKING_VIEW = "ranking";

export const exploreUrlQueryToValue = (
  query: ParsedUrlQuery,
): ExploreViewValue => {
  const criteria: GameRankingCriteriaDto = {};
  for (const key of [
    "ids",
    "status",
    "category",
    "themes",
    "gameModes",
    "platforms",
    "genres",
  ] as const) {
    const value = query[key];
    if (typeof value !== "string") continue;
    const values = value
      .split(",")
      .filter((part) => /^\d+$/.test(part))
      .map(Number)
      .filter(
        (id) =>
          Number.isSafeInteger(id) &&
          (key === "status" || key === "category" ? id >= 0 : id > 0),
      );
    const valid =
      key === "status"
        ? values.filter((id) => Object.values(Game.status).includes(id))
        : key === "category"
          ? values.filter((id) => Object.values(Game.category).includes(id))
          : values;
    if (valid.length) Object.assign(criteria, { [key]: valid });
  }
  const selectedPeriod =
    typeof query.period === "string" &&
    Object.values(period).includes(query.period as period)
      ? (query.period as period)
      : DEFAULT_EXPLORE_SCREEN_PERIOD;
  const showsRanking =
    Object.keys(criteria).length > 0 || query.view === RANKING_VIEW;
  return { period: selectedPeriod, ...(showsRanking && { criteria }) };
};

export const exploreValueToUrlQuery = ({
  period,
  criteria,
}: ExploreViewValue) => {
  const query: Record<string, string> = {};
  if (period !== DEFAULT_EXPLORE_SCREEN_PERIOD) query.period = period;
  for (const [key, value] of Object.entries(criteria ?? {}))
    if (value?.length) query[key] = value.join(",");
  if (criteria && !Object.values(criteria).some((value) => value?.length))
    query.view = RANKING_VIEW;
  return query;
};

/**
 * Destination of a legacy `/explore?<filter>` URL, keeping its query, or
 * `null` when the URL has no Explore games query and must stay on `/explore`.
 */
export const getExploreLegacyRedirectDestination = (
  query: ParsedUrlQuery,
  options: { resolvedUrl?: string; locale?: string } = {},
): string | null => {
  if (!hasExploreFilterQuery(query)) return null;

  const resolvedSearch = options.resolvedUrl?.includes("?")
    ? options.resolvedUrl.slice(options.resolvedUrl.indexOf("?"))
    : "";
  let search = resolvedSearch;
  if (!search) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) continue;
      for (const item of Array.isArray(value) ? value : [value]) {
        params.append(key, item);
      }
    }
    const serialized = params.toString().replace(/%2C/gi, ",");
    search = serialized ? `?${serialized}` : "";
  }

  // The locale of a GSSP redirect destination is not added by Next.
  const prefix =
    options.locale && options.locale !== "en" ? `/${options.locale}` : "";
  return `${prefix}/explore/games${search}`;
};
