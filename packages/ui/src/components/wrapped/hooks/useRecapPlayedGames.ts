import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { RecapPeriod } from "#@/components/wrapped/hooks/useRecapSummary";
import { FindAllPlaytimeFiltersDto, PlaytimeService } from "@repo/wrapper/server";
import { useQuery } from "@tanstack/react-query";

/** Enough for a full back side after dropping the front's games and repeats. */
const LIMIT = 60;

/**
 * For servers whose summary only ranks five games: the ids of the games played
 * in the period, ordered by all-time playtime (no per-period figure). A game has one
 * playtime row per store and platform, so ids are deduplicated.
 */
export function useRecapPlayedGames(period: RecapPeriod, enabled: boolean) {
  const userId = useUserId();

  return useQuery({
    queryKey: ["playtime", "user", userId, "recap", period],
    queryFn: async () => {
      const response =
        await PlaytimeService.playtimeControllerFindAllByUserIdWithFiltersV1(
          userId!,
          {
            period: period as FindAllPlaytimeFiltersDto.period,
            orderBy: { totalPlaytimeSeconds: "DESC" },
            limit: LIMIT,
          },
        );
      return [...new Set(response.data.map((playtime) => playtime.gameId))];
    },
    enabled: !!userId && enabled,
    staleTime: 5 * 60 * 1000,
  });
}
