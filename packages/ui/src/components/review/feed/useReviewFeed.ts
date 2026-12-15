import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  ReviewFeedItemDto,
  ReviewFeedPaginatedResponseDto,
  ReviewsService,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";

export const REVIEW_FEED_PAGE_SIZE = 30;

export interface UseReviewFeedOptions {
  criteria: "all" | "following";
  rating?: number;
  withContent?: boolean;
  enabled?: boolean;
}

export const getReviewFeedQueryKey = ({
  criteria,
  rating,
  withContent,
  viewerId,
}: UseReviewFeedOptions & { viewerId?: string }) => [
  "reviews",
  "feed",
  "list",
  criteria,
  rating ?? null,
  withContent === true ? true : null,
  viewerId ?? null,
];

export function useReviewFeed({
  criteria,
  rating,
  withContent,
  enabled = true,
}: UseReviewFeedOptions) {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getReviewFeedQueryKey({
    criteria,
    rating,
    withContent,
    viewerId,
  });
  const query = useInfiniteQuery<
    ReviewFeedPaginatedResponseDto,
    Error,
    InfiniteData<ReviewFeedPaginatedResponseDto>,
    readonly unknown[],
    string | null
  >({
    queryKey,
    queryFn: ({ pageParam }) =>
      ReviewsService.reviewsControllerFindFeedV1(
        criteria,
        rating,
        withContent === true ? true : undefined,
        pageParam ?? undefined,
        undefined,
        REVIEW_FEED_PAGE_SIZE,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage && lastPage.nextCursor
        ? lastPage.nextCursor
        : undefined,
    enabled,
    placeholderData: (previous) => previous,
  });

  const items: ReviewFeedItemDto[] =
    query.data?.pages.flatMap((page) => page.data) ?? [];
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKey.slice(0, 2) });

  return {
    ...query,
    items,
    queryKey,
    invalidate,
  };
}
