import { useEffect } from "react";
import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  ReviewsService,
  type GameReviewsFeedResponseDto,
  type ReviewFeedItemDto,
} from "@repo/wrapper/server";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { seedFeedStatistics } from "./useReviewFeed";

export const GAME_REVIEWS_FEED_PAGE_SIZE = 20;
export const GAME_REVIEWS_FEED_QUERY_KEY = ["reviews", "game-feed"] as const;

export type GameReviewsFeedSort = "trending" | "recent" | "rating";

export interface UseGameReviewsFeedOptions {
  gameId: number;
  sort?: GameReviewsFeedSort;
  rating?: number;
  withContent?: boolean;
  limit?: number;
  enabled?: boolean;
}

export function getGameReviewsFeedQueryKey({
  gameId,
  sort = "trending",
  rating,
  withContent,
  limit = GAME_REVIEWS_FEED_PAGE_SIZE,
  viewerId,
}: UseGameReviewsFeedOptions & { viewerId?: string }) {
  return [
    ...GAME_REVIEWS_FEED_QUERY_KEY,
    gameId,
    sort,
    rating ?? null,
    withContent === true ? true : null,
    limit,
    viewerId ?? null,
  ] as const;
}

export function useGameReviewsFeed({
  gameId,
  sort = "trending",
  rating,
  withContent,
  limit = GAME_REVIEWS_FEED_PAGE_SIZE,
  enabled = true,
}: UseGameReviewsFeedOptions) {
  const viewerId = useUserId();
  const { isPending: sessionPending } = authClient.useSession();
  const queryClient = useQueryClient();
  const queryKey = getGameReviewsFeedQueryKey({
    gameId,
    sort,
    rating,
    withContent,
    limit,
    viewerId,
  });
  const requestEnabled = enabled && !sessionPending;
  const query = useInfiniteQuery<
    GameReviewsFeedResponseDto,
    Error,
    InfiniteData<GameReviewsFeedResponseDto>,
    readonly unknown[],
    string | null
  >({
    queryKey,
    queryFn: async ({ pageParam }) => {
      const response = await ReviewsService.reviewsControllerFindGameFeedV1(
        gameId,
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
      sort !== "trending" && lastPage.hasNextPage && lastPage.nextCursor
        ? lastPage.nextCursor
        : undefined,
    enabled: requestEnabled,
  });

  const pages = query.data?.pages;
  useEffect(() => {
    if (!pages) return;
    for (const page of pages) {
      seedFeedStatistics(queryClient, page, viewerId);
    }
  }, [pages, queryClient, viewerId]);

  const items: ReviewFeedItemDto[] = pages?.flatMap((page) => page.data) ?? [];
  const score = pages?.[0]?.score ?? null;
  const ownReview = pages?.[0]?.ownReview ?? null;
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKey.slice(0, 2) });

  return {
    ...query,
    isLoading: query.isLoading || (enabled && sessionPending),
    items,
    score,
    ownReview,
    queryKey,
    invalidate,
  };
}
