import { useQuery } from "@tanstack/react-query";
import { ReviewsService } from "../../../../../wrapper/src/server";
import { getReviewCaptureRefetchInterval } from "#@/components/review/captures/reviewCapturePolling";

export function useReviewsForUserId(
  userId: string,
  offset?: number,
  limit?: number,
) {
  return useQuery({
    queryKey: ["reviews", "all", userId, offset, limit],
    queryFn: async () => {
      return await ReviewsService.reviewsControllerFindAllByUserIdV1(
        userId,
        offset,
        limit,
      );
    },
    refetchInterval: (query) =>
      getReviewCaptureRefetchInterval(query, query.state.data?.data),
    refetchIntervalInBackground: false,
  });
}
