import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  FindAllPlaytimeFiltersDto,
  FindAllPlaytimeResponseDto,
  Game,
  PlaytimeService,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import { useGames } from "#@/components/game/hooks/useGames";
import { createLibraryQuery } from "#@/components/library/state";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { trendingGamesOptions } from "#@/components/statistics/hooks/useTrendingGames";
import {
  ConsoleHeroFocus,
  useConsoleHeroFocus,
} from "#@/theme/experiences/console/ConsoleHero";
import { CONSOLE_GAME_RELATIONS } from "#@/theme/experiences/console/ConsoleGameRow";
import { V5_WIDE_LIMITS, useV5WideTier, type V5WideTier } from "../shared";
import {
  getHomeV5HeroRowGameIds,
  pickHomeV5HeroFocus,
  type HomeV5HeroFocusSource,
} from "./heroFocus";

/** Playtime rows can repeat a game per platform, so wider rows fetch extra. */
const HERO_PLAYTIME_LIMITS: Record<V5WideTier, number> = {
  base: 10,
  large: 14,
  wide: 16,
  ultrawide: 18,
};
/**
 * Base and large stay at 10 because the SSR prefetch shares that trending
 * query key with a limit of 10.
 */
const HERO_TRENDING_LIMITS: Record<V5WideTier, number> = {
  base: 10,
  large: 10,
  wide: 16,
  ultrawide: 18,
};
const HERO_PLAYTIME_ORDER_BY = { lastPlayedDate: "DESC" } as const;

/** Library query of the "playing, updated last" fallback. */
function createPlayingQuery() {
  return {
    ...createLibraryQuery(),
    status: ["playing"] as "playing"[],
    sort: "lastActivity" as const,
    dir: "desc" as const,
  };
}

export interface HomeV5HeroFocus extends ConsoleHeroFocus {
  /** Focused game with hero relations (cover, artwork, screenshots). */
  focused?: Game;
  focusedId?: number;
  /** Where the current focus came from. */
  source?: HomeV5HeroFocusSource;
  /** Hero is showing trending because the viewer has no focus game. */
  isTrendingFallback: boolean;
  /** Ids of the cover row, in display order. */
  rowGameIds: number[];
  isLoading: boolean;
}

/**
 * Focus game of the signed-in hero and its cover row.
 *
 * The focus follows the annotated priority (latest `lastPlayedDate` → library
 * `playing` updated last → trending) and every cover of the row can take it
 * over, which is what makes the backdrop, title, meta and actions follow.
 */
export function useHomeV5HeroFocus(
  layout: "web" | "mobile" = "web",
): HomeV5HeroFocus {
  const userId = useUserId();
  const consoleFocus = useConsoleHeroFocus({ trailer: false });
  const wideTier = useV5WideTier();
  // Mobile layout keeps its original size at every viewport width.
  const tier: V5WideTier = layout === "mobile" ? "base" : wideTier;
  const rowSize = V5_WIDE_LIMITS[tier].heroCovers;
  const playtimeLimit = HERO_PLAYTIME_LIMITS[tier];
  const trendingLimit = HERO_TRENDING_LIMITS[tier];

  // Same key as `usePlaytimeForUser` so the requests are shared, but gated on
  // the session: an anonymous render cannot ask for an empty user's playtime.
  const playtimeQuery = useQuery<FindAllPlaytimeResponseDto>({
    queryKey: [
      "playtime",
      "user",
      userId,
      FindAllPlaytimeFiltersDto.period.ALL,
      0,
      playtimeLimit,
      HERO_PLAYTIME_ORDER_BY,
      userId ?? null,
    ],
    queryFn: () =>
      PlaytimeService.playtimeControllerFindAllByUserIdWithFiltersV1(userId!, {
        offset: 0,
        limit: playtimeLimit,
        period: FindAllPlaytimeFiltersDto.period.ALL,
        orderBy: HERO_PLAYTIME_ORDER_BY,
      }),
    enabled: !!userId,
    staleTime: Infinity,
    // Keep the row while a wider tier fetches, but never across users.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[2] === userId ? previousData : undefined,
  });

  const playtimes = playtimeQuery.data?.data;
  const playtimeSettled =
    !userId || playtimeQuery.isSuccess || playtimeQuery.isError;
  const playtimeGameIds = (playtimes ?? []).map((playtime) => playtime.gameId);
  const playtimePick = pickHomeV5HeroFocus({ playtimes });

  // Fallback 2: library game with status `playing`, updated last.
  const libraryEnabled = !!userId && playtimeSettled && !playtimePick.gameId;
  const playingQuery = useLibraryEntries({
    ownerId: userId,
    query: createPlayingQuery(),
    limit: 1,
    enabled: libraryEnabled,
  });
  const libraryPlayingGameId = playingQuery.entries[0]?.gameId;
  const librarySettled =
    !libraryEnabled || playingQuery.isSuccess || playingQuery.isError;

  // Fallback 3: trending games (row fallback too).
  // Needed both as focus fallback and as the row's fallback, so it loads
  // whenever the viewer has no playtime of their own.
  const trendingEnabled =
    playtimeSettled && librarySettled && !playtimePick.gameId;
  const trendingQuery = useQuery({
    ...trendingGamesOptions({
      ...DEFAULT_SEARCH_TRENDING_GAMES_DTO,
      limit: trendingLimit,
    }),
    enabled: trendingEnabled,
    placeholderData: keepPreviousData,
  });
  const trendingGameIds = (trendingQuery.data?.items ?? [])
    .map((item) => item.sourceId)
    .filter((id): id is number => typeof id === "number");

  const pick = pickHomeV5HeroFocus({
    playtimes,
    libraryPlayingGameId,
    trendingGameId: trendingGameIds[0],
  });

  const baseRowGameIds = getHomeV5HeroRowGameIds(
    playtimeGameIds,
    trendingGameIds,
  ).slice(0, rowSize);
  // The focus always has its tile in the row, even when it came from the
  // library fallback instead of the row's own source.
  const rowGameIds =
    pick.gameId != null && !baseRowGameIds.includes(pick.gameId)
      ? [pick.gameId, ...baseRowGameIds].slice(0, rowSize)
      : baseRowGameIds;

  const focusedId = consoleFocus.focused?.id ?? pick.gameId;
  const gameIds =
    focusedId != null ? [...new Set([focusedId, ...rowGameIds])] : undefined;
  const gamesQuery = useGames({
    gameIds,
    relations: CONSOLE_GAME_RELATIONS,
  });
  const focused =
    consoleFocus.focused ??
    gamesQuery.data?.find((game) => game.id === focusedId);

  return {
    ...consoleFocus,
    focused,
    focusedId,
    source: pick.source,
    isTrendingFallback: pick.source === "trending",
    rowGameIds,
    isLoading:
      playtimeQuery.isLoading ||
      (libraryEnabled && playingQuery.isLoading) ||
      (trendingEnabled && trendingQuery.isLoading) ||
      gamesQuery.isLoading,
  };
}
