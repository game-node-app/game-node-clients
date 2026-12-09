import { useMutation } from "@tanstack/react-query";
import {
  RecommendationService,
  type PickerDuelResponseDto,
  type PickerFiltersDto,
} from "@repo/wrapper/server";
import { createErrorNotification } from "#@/util";

/** Up to 8 distinct weighted-random candidates for the duel of 8. */
export function usePickerDuel() {
  return useMutation<PickerDuelResponseDto, Error, PickerFiltersDto>({
    mutationFn: (filters) =>
      RecommendationService.recommendationPickerControllerDuelV1(filters),
    onError: createErrorNotification,
  });
}
