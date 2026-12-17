import { useEffect, useState } from "react";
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
import { getReviewCaptureRefetchInterval } from "#@/components/review/captures/reviewCapturePolling";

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
    refetchInterval: (query) =>
      getReviewCaptureRefetchInterval(
        query,
        query.state.data?.pages.flatMap((page) => [
          ...page.data,
          ...(page.ownReview ? [page.ownReview] : []),
        ]),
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
  const score = pages?.[0]?.score ?? null;

  const firstPage = pages?.[0];
  const ownReviewKey = `${gameId}:${viewerId ?? ""}`;
  const [lastOwnReview, setLastOwnReview] = useState<{
    key: string;
    ownReview: ReviewFeedItemDto | null;
  } | null>(null);
  useEffect(() => {
    if (!firstPage) return;
    const nextOwnReview = firstPage.ownReview ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preserve the known own review while a filtered query loads
    setLastOwnReview((previous) =>
      previous?.key === ownReviewKey && previous.ownReview === nextOwnReview
        ? previous
        : { key: ownReviewKey, ownReview: nextOwnReview },
    );
  }, [firstPage, ownReviewKey]);

  // `undefined` means the own-review lookup has not resolved yet; `null` means
  // the server confirmed the viewer has no review for this game.
  const ownReview: ReviewFeedItemDto | null | undefined = firstPage
    ? (firstPage.ownReview ?? null)
    : lastOwnReview?.key === ownReviewKey
      ? lastOwnReview.ownReview
      : undefined;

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
