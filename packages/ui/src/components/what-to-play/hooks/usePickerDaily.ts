import {
  RecommendationService,
  type PickerDailyResponseDto,
} from "@repo/wrapper/server";
import { useQuery } from "@tanstack/react-query";

/**
 * The daily picks are stable for the (user, UTC day): they only change at
 * midnight or when the user snoozes one of them. Snoozes invalidate the
 * `["recommendation", "picker"]` prefix (see the picker mutations), so a longer
 * stale time here only avoids refetching the same day's picks on every mount.
 */
const PICKER_DAILY_STALE_TIME = 30 * 60 * 1000;

export function getPickerDailyQueryKey(userId: string | undefined) {
  return ["recommendation", "picker", "daily", userId ?? null];
}

/**
 * Up to three planned games of the signed-in user's library, picked for the
 * current day. `items` is empty when the library has fewer than 5 planned games.
 */
export function usePickerDaily(userId: string | undefined) {
  return useQuery<PickerDailyResponseDto>({
    queryKey: getPickerDailyQueryKey(userId),
    queryFn: () =>
      RecommendationService.recommendationPickerControllerDailyV1(),
    enabled: !!userId,
    staleTime: PICKER_DAILY_STALE_TIME,
    retry: false,
  });
}
