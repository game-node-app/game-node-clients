import { useQuery } from "@tanstack/react-query";
import { ReviewsService } from "../../../../../wrapper/src/server";
import { getReviewCaptureRefetchInterval } from "#@/components/review/captures/reviewCapturePolling";

export function useReviews(reviewsIds: string[] | undefined) {
  return useQuery({
    queryKey: ["review", "all", reviewsIds],
    queryFn: async () => {
      if (reviewsIds == undefined) return null;
      const all = await ReviewsService.reviewsControllerFindAllByIdV1({
        reviewsIds,
      });
      return all;
    },
    refetchInterval: (query) =>
      getReviewCaptureRefetchInterval(query, query.state.data ?? undefined),
    refetchIntervalInBackground: false,
  });
}
