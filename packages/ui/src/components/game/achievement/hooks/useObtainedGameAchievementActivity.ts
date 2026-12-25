import { queryOptions, useQuery } from "@tanstack/react-query";
import { GameAchievementService } from "@repo/wrapper/server";

export function getObtainedGameAchievementActivityOptions(
  id: number | null | undefined,
) {
  return queryOptions({
    queryKey: ["game", "achievements", "obtained", "activity", id],
    queryFn: async () => {
      return GameAchievementService.gameAchievementV2ControllerFindActivityByIdV2(
        id!,
      );
    },
  });
}

export function useObtainedGameAchievementActivity(
  id: number | null | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    ...getObtainedGameAchievementActivityOptions(id),
    enabled: (options?.enabled ?? true) && !!id,
  });
}
