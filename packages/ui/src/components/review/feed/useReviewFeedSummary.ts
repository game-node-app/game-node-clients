import { useQuery } from "@tanstack/react-query";
import { ReviewsService } from "@repo/wrapper/server";

export function useReviewFeedSummary() {
  return useQuery({
    queryKey: ["reviews", "feed", "summary"],
    queryFn: () => ReviewsService.reviewsControllerGetFeedSummaryV1(),
    staleTime: 60_000,
  });
}
