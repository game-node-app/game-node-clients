import { useQuery } from "@tanstack/react-query";
import { GameAchievementService } from "@repo/wrapper/server";

/**
 * Number of achievements of the game's preferred store (the first group the
 * API returns, in store order), used by the achievements tab count. Kept on
 * its own key so the tabs can paint the count without the obtained merge of
 * `useGameAchievementsV2`.
 */
export function useGameAchievementsCount(gameId: number | undefined) {
  return useQuery({
    queryKey: ["game", "achievements", gameId, "count"],
    enabled: !!gameId,
    queryFn: async (): Promise<number> => {
      const groups =
        await GameAchievementService.gameAchievementV2ControllerFindAllByGameIdV2(
          gameId!,
        );
      return groups.at(0)?.achievements.length ?? 0;
    },
  });
}
