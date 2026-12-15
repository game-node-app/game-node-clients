import { useMemo } from "react";
import { useGames } from "#@/components/game/hooks/useGames";
import { useReviews } from "#@/components/review/hooks/useReviews";
import { hasReviewContent } from "#@/components/review/util/hasReviewContent";
import { useTrendingReviews } from "#@/components/statistics/hooks/useTrendingReviews";
import { StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";

const TRENDING_FEED_LIMIT = 50;

export interface UseTrendingReviewFeedOptions {
  rating?: number;
  withContent?: boolean;
  enabled?: boolean;
}

/**
 * "Em alta": the statistics ranking gives the ordered review ids; the reviews
 * and their games come from the shared reads, enriched into the same card model
 * as the general feed and filtered (rating / with text) on the client.
 */
export function useTrendingReviewFeed({
  rating,
  withContent,
  enabled = true,
}: UseTrendingReviewFeedOptions) {
  const trendingQuery = useTrendingReviews(
    {
      period: StatisticsRankingsRequestDto.period.WEEK,
      offset: 0,
      limit: TRENDING_FEED_LIMIT,
    },
    { enabled },
  );

  const reviewIds = useMemo(
    () =>
      (trendingQuery.data?.items ?? [])
        .map((entry) => entry.sourceId)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    [trendingQuery.data],
  );

  const reviewsQuery = useReviews(enabled ? reviewIds : undefined);
  const reviews = useMemo(
    () => (Array.isArray(reviewsQuery.data) ? reviewsQuery.data : []),
    [reviewsQuery.data],
  );
  const gameIds = useMemo(
    () => [...new Set(reviews.map((review) => review.gameId))],
    [reviews],
  );
  const gamesQuery = useGames(
    {
      gameIds,
      relations: { cover: true },
    },
    false,
  );

  const items = useMemo<ReviewFeedItemDto[]>(() => {
    if (!enabled) return [];
    const reviewsById = new Map(reviews.map((review) => [review.id, review]));
    const gamesById = new Map(
      (gamesQuery.data ?? []).map((game) => [game.id, game]),
    );

    return reviewIds.flatMap((id) => {
      const review = reviewsById.get(id);
      if (!review) return [];
      const game = gamesById.get(review.gameId) ?? review.game;
      if (!game) return [];
      if (
        rating != null &&
        Math.round(review.rating * 2) / 2 !== Math.round(rating * 2) / 2
      ) {
        return [];
      }
      if (withContent === true && !hasReviewContent(review.content)) return [];

      return [
        {
          id: review.id,
          content: review.content,
          rating: review.rating,
          gameId: review.gameId,
          profileUserId: review.profileUserId,
          profile: review.profile,
          game: {
            id: game.id,
            name: game.name,
            slug: game.slug,
            cover: game.cover
              ? {
                  id: game.cover.id,
                  imageId: game.cover.imageId ?? null,
                  url: game.cover.url ?? null,
                  width: game.cover.width ?? null,
                  height: game.cover.height ?? null,
                  alphaChannel: game.cover.alphaChannel ?? null,
                  animated: game.cover.animated ?? null,
                }
              : null,
          },
          authorContext: null,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          statisticsTargetId: review.statisticsTargetId ?? null,
        } satisfies ReviewFeedItemDto,
      ];
    });
  }, [enabled, gamesQuery.data, rating, reviewIds, reviews, withContent]);

  const isLoading =
    enabled &&
    (trendingQuery.isLoading ||
      (reviewIds.length > 0 && reviewsQuery.isLoading));
  const isError = trendingQuery.isError || reviewsQuery.isError;
  const refetch = () => {
    void trendingQuery.refetch();
    void reviewsQuery.refetch();
  };

  return {
    items,
    total: items.length,
    isLoading,
    isError,
    isFetching: trendingQuery.isFetching || reviewsQuery.isFetching,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: () => undefined,
    refetch,
    isEmptyRanking: (trendingQuery.data?.items.length ?? 0) === 0,
  };
}
