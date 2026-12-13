import { queryOptions, useQuery } from "@tanstack/react-query";
import { ReviewsService } from "@repo/wrapper/server";

/**
 * Score of a game's reviews. Shared so the hero, the overview and anything else
 * reading it hit one cache entry instead of one request per component.
 */
export function reviewsScoreOptions(gameId: number | undefined) {
  return queryOptions({
    queryKey: ["review", "score", gameId],
    queryFn: () => ReviewsService.reviewsControllerGetScoreForGameIdV1(gameId!),
    enabled: !!gameId,
  });
}

export function useReviewsScore(gameId: number | undefined) {
  return useQuery(reviewsScoreOptions(gameId));
}
