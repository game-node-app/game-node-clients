import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  RecommendationService,
  type PickerCountResponseDto,
  type PickerFiltersDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";

export function getPickerCountQueryKey(
  userId: string | undefined,
  filters: PickerFiltersDto,
) {
  return ["recommendation", "picker", "count", userId ?? null, filters];
}

/**
 * How many games match the current filters. Keeps the previous answer while
 * the new one loads so the footer count does not flash an empty state on every
 * chip click.
 */
export function usePickerCount(filters: PickerFiltersDto, enabled = true) {
  const userId = useUserId();

  return useQuery<PickerCountResponseDto>({
    queryKey: getPickerCountQueryKey(userId, filters),
    queryFn: () =>
      RecommendationService.recommendationPickerControllerCountV1(filters),
    enabled: !!userId && enabled,
    placeholderData: keepPreviousData,
  });
}
