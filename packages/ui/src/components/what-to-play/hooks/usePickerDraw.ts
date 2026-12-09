import { useMutation } from "@tanstack/react-query";
import {
  RecommendationService,
  type PickerDrawResponseDto,
  type PickerFiltersDto,
} from "@repo/wrapper/server";
import { createErrorNotification } from "#@/util";

/**
 * Weighted draw of one game for the current filters. `excludeGameIds` carries
 * the games already shown this session ("Draw another").
 */
export function usePickerDraw() {
  return useMutation<PickerDrawResponseDto, Error, PickerFiltersDto>({
    mutationFn: (filters) =>
      RecommendationService.recommendationPickerControllerDrawV1(filters),
    onError: createErrorNotification,
  });
}
