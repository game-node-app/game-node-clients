import { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";
import {
  FindReviewPaginatedDto,
  ReviewsService,
} from "../../../../../wrapper/src/server";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TBasePaginationRequest } from "#@/util/types/pagination";
import { getReviewCaptureRefetchInterval } from "#@/components/review/captures/reviewCapturePolling";

/**
 * Columns of the review entity the listing accepts in `orderBy` (see the
 * server's `FindReviewDto`, which extends `BaseFindDto`).
 */
export type TReviewsOrderBy = Partial<
  Record<"createdAt" | "updatedAt" | "rating", "ASC" | "DESC">
>;

export interface TReviewsForGameIdRequest extends TBasePaginationRequest {
  orderBy?: TReviewsOrderBy;
}

export default function useReviewsForGameId(
  gameId: number,
  dto?: TReviewsForGameIdRequest,
  enabled = true,
): ExtendedUseQueryResult<FindReviewPaginatedDto> {
  const queryClient = useQueryClient();
  const queryKey = ["review", gameId, dto];
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKey.slice(0, 2) });

  return {
    ...useQuery({
      queryKey,
      queryFn: async () => {
        return ReviewsService.reviewsControllerFindAllByGameIdV1(
          gameId!,
          dto?.offset,
          dto?.limit,
          dto?.orderBy,
        );
      },
      enabled: enabled && !!gameId,
      refetchInterval: (query) =>
        getReviewCaptureRefetchInterval(query, query.state.data?.data),
      refetchIntervalInBackground: false,
    }),

    queryKey,
    invalidate,
  };
}
