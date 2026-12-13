import { queryOptions } from "@tanstack/react-query";
import {
  GameAchievementGroupDto,
  GameAchievementService,
} from "@repo/wrapper/server";

/**
 * How long the store catalogues of a game are considered fresh. They only
 * change when a provider is synced again, so both the achievements tab count
 * and the achievements list can share a single read.
 */
export const GAME_AVAILABLE_ACHIEVEMENTS_STALE_TIME = 5 * 60 * 1000;

/**
 * Every achievement a game has, grouped by store, without any obtained
 * progress. Shared by `useGameAchievementsCount` and `useGameAchievementsV2`
 * so the page no longer fetches the same catalogue twice.
 */
export function gameAvailableAchievementsOptions(gameId: number) {
  return queryOptions<GameAchievementGroupDto[]>({
    queryKey: ["game", "achievements", gameId, "available"],
    queryFn: () =>
      GameAchievementService.gameAchievementV2ControllerFindAllByGameIdV2(
        gameId,
      ),
    staleTime: GAME_AVAILABLE_ACHIEVEMENTS_STALE_TIME,
  });
}
