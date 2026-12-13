import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GameAchievementGroupDto,
  GameAchievementService,
  GameAchievementWithObtainedInfo,
  GameObtainedAchievementDto,
} from "@repo/wrapper/server";
import { gameAvailableAchievementsOptions } from "#@/components/game/achievement/hooks/gameAvailableAchievementsOptions";

export interface GameAchievementExtendedGroup extends GameAchievementGroupDto {
  achievements: GameAchievementWithObtainedInfo[];
}

export function useGameAchievementsV2(
  userId: string | undefined,
  gameId: number,
  withObtained = true,
  options?: { enabled?: boolean },
) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["game", "achievements", gameId, userId],
    enabled: options?.enabled ?? true,
    queryFn: async (): Promise<GameAchievementExtendedGroup[]> => {
      // Reuse the fresh shared catalogue on initial load (avoiding a duplicate
      // request with `useGameAchievementsCount`), while explicit refetches
      // (`refetchQueries`, retry, pull-to-refresh) force a fresh catalogue read.
      const existing = queryClient.getQueryState([
        "game",
        "achievements",
        gameId,
        userId,
      ]);
      const isRefetch = (existing?.dataUpdateCount ?? 0) > 0;
      const availableAchievementsPromise = queryClient.fetchQuery({
        ...gameAvailableAchievementsOptions(gameId),
        ...(isRefetch ? { staleTime: 0 } : {}),
      });
      const obtainedAchievementsPromise: Promise<GameObtainedAchievementDto[]> =
        userId && withObtained
          ? GameAchievementService.gameAchievementV2ControllerFindAllObtainedByUserIdAndGameIdV2(
              userId,
              gameId,
            )
          : Promise.resolve([]);

      const [availableAchievements, obtainedAchievements] = await Promise.all([
        availableAchievementsPromise,
        obtainedAchievementsPromise,
      ]);

      return availableAchievements.map(
        (achievementGroup): GameAchievementExtendedGroup => {
          const obtainedInSource = obtainedAchievements.filter(
            (oa) => oa.source === achievementGroup.source,
          );

          const extendedAchievements = achievementGroup.achievements.map(
            (achievement): GameAchievementWithObtainedInfo => {
              const relatedObtainedAchievement = obtainedInSource.find(
                (oa) => oa.externalId === achievement.externalId,
              );
              return {
                ...achievement,
                isObtained: relatedObtainedAchievement?.isObtained ?? false,
                obtainedAt: relatedObtainedAchievement?.obtainedAt ?? null,
              };
            },
          );

          return {
            ...achievementGroup,
            achievements: extendedAchievements,
          };
        },
      );
    },
  });
}
