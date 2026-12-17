import { useEffect } from "react";
import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  ReviewsService,
  type ProfileReviewsFeedResponseDto,
  type ReviewFeedItemDto,
} from "@repo/wrapper/server";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ReviewFeedRating } from "./feedModel";
import { seedFeedStatistics } from "./useReviewFeed";
import { getReviewCaptureRefetchInterval } from "#@/components/review/captures/reviewCapturePolling";

export const PROFILE_REVIEWS_FEED_PAGE_SIZE = 20;
export const PROFILE_REVIEWS_FEED_QUERY_KEY = [
  "reviews",
  "profile-feed",
] as const;

export type ProfileReviewsFeedSort = "recent" | "rating";

export interface UseProfileReviewsFeedOptions {
  userId: string | undefined;
  sort?: ProfileReviewsFeedSort;
  rating?: ReviewFeedRating;
  withContent?: boolean;
  limit?: number;
  enabled?: boolean;
}

export function getProfileReviewsFeedQueryKey({
  userId,
  sort = "recent",
  rating,
  withContent,
  limit = PROFILE_REVIEWS_FEED_PAGE_SIZE,
  viewerId,
}: UseProfileReviewsFeedOptions & { viewerId?: string }) {
  return [
    ...PROFILE_REVIEWS_FEED_QUERY_KEY,
    userId ?? null,
    sort,
    rating ?? null,
    withContent === true ? true : null,
    limit,
    viewerId ?? null,
  ] as const;
}

export function useProfileReviewsFeed({
  userId,
  sort = "recent",
  rating,
  withContent,
  limit = PROFILE_REVIEWS_FEED_PAGE_SIZE,
  enabled = true,
}: UseProfileReviewsFeedOptions) {
  const viewerId = useUserId();
  const { isPending: sessionPending } = authClient.useSession();
  const queryClient = useQueryClient();
  const queryKey = getProfileReviewsFeedQueryKey({
    userId,
    sort,
    rating,
    withContent,
    limit,
    viewerId,
  });
  const requestEnabled = enabled && !!userId && !sessionPending;
  const query = useInfiniteQuery<
    ProfileReviewsFeedResponseDto,
    Error,
    InfiniteData<ProfileReviewsFeedResponseDto>,
    readonly unknown[],
    string | null
  >({
    queryKey,
    queryFn: async ({ pageParam }) => {
      if (!userId) throw new Error("Missing profile user id");
      const response = await ReviewsService.reviewsControllerFindProfileFeedV1(
        userId,
        sort,
        rating,
        withContent === true ? true : undefined,
        pageParam ?? undefined,
        limit,
      );
      seedFeedStatistics(queryClient, response, viewerId);
      return response;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage && lastPage.nextCursor
        ? lastPage.nextCursor
        : undefined,
    enabled: requestEnabled,
    refetchInterval: (query) =>
      getReviewCaptureRefetchInterval(
        query,
        query.state.data?.pages.flatMap((page) => page.data),
      ),
    refetchIntervalInBackground: false,
  });

  const pages = query.data?.pages;
  useEffect(() => {
    if (!pages) return;
    for (const page of pages) {
      seedFeedStatistics(queryClient, page, viewerId);
    }
  }, [pages, queryClient, viewerId]);

  const items: ReviewFeedItemDto[] = pages?.flatMap((page) => page.data) ?? [];
  const summary = pages?.[0]?.summary ?? null;
  const viewer = pages?.[0]?.viewer ?? null;
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKey.slice(0, 2) });

  return {
    ...query,
    isLoading: query.isLoading || (enabled && sessionPending),
    items,
    summary,
    viewer,
    queryKey,
    invalidate,
  };
}
