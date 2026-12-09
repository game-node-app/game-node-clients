import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  RecommendationService,
  type PickerFiltersDto,
  type PickerSuggestionDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";

type PickerPlaytime = "any" | "short" | "medium" | "long";

export function getPickerSuggestionQueryKey(
  userId: string | undefined,
  gameId: number | null | undefined,
  playtime: PickerPlaytime = "any",
) {
  return [
    "recommendation",
    "picker",
    "suggestion",
    userId ?? null,
    gameId ?? null,
    playtime,
  ];
}

/**
 * The result step for a known game (a home suggestion or a duel winner):
 * reasons and library data of the game, independent of the current draw.
 */
export function usePickerSuggestion(
  gameId: number | null | undefined,
  playtime: PickerPlaytime = "any",
): ExtendedUseQueryResult<PickerSuggestionDto> {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getPickerSuggestionQueryKey(userId, gameId, playtime);

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        RecommendationService.recommendationPickerControllerSuggestionV1({
          gameId: gameId!,
          ...(playtime !== "any"
            ? { playtime: playtime as PickerFiltersDto["playtime"] }
            : {}),
        }),
      enabled: !!userId && gameId != null,
    }),
    queryKey,
    invalidate: () => queryClient.invalidateQueries({ queryKey }),
  };
}
