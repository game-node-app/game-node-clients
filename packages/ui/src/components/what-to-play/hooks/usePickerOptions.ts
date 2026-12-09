import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  RecommendationService,
  type PickerOptionsResponseDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";

export function getPickerOptionsQueryKey(userId: string | undefined) {
  return ["recommendation", "picker", "options", userId ?? null];
}

/**
 * Status counts, the user's collections and the platforms of their library
 * entries, used by the filters step. Owner-only: gated by the signed-in user.
 */
export function usePickerOptions(
  enabled = true,
): ExtendedUseQueryResult<PickerOptionsResponseDto> {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getPickerOptionsQueryKey(userId);

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        RecommendationService.recommendationPickerControllerGetOptionsV1(),
      enabled: !!userId && enabled,
    }),
    queryKey,
    invalidate: () => queryClient.invalidateQueries({ queryKey }),
  };
}
