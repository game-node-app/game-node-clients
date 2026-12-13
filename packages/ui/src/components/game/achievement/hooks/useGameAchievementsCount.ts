import { useQuery } from "@tanstack/react-query";
import { gameAvailableAchievementsOptions } from "#@/components/game/achievement/hooks/gameAvailableAchievementsOptions";

/**
 * Number of achievements of the game's preferred store (the first group the
 * API returns, in store order), used by the achievements tab count.
 *
 * Reads the shared store catalogue, so the achievements list of the same page
 * reuses this response instead of requesting it again.
 */
export function useGameAchievementsCount(gameId: number | undefined) {
  return useQuery({
    ...gameAvailableAchievementsOptions(gameId!),
    enabled: !!gameId,
    select: (groups) => groups.at(0)?.achievements.length ?? 0,
  });
}
