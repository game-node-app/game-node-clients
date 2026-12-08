import {
  CenteredErrorMessage,
  CenteredLoading,
  ReviewListItemModal,
} from "#@/components";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { GameReviewCard } from "#@/components/game/info/review/GameReviewCard";
import { GameReviewPagination } from "#@/components/game/info/review/GameReviewPagination";
import {
  GameInfoReviewSortTabs,
  type GameReviewSortOption,
} from "#@/components/game/info/review/GameInfoReviewSortTabs";
import useReviewsForGameId, {
  TReviewsOrderBy,
} from "#@/components/review/hooks/useReviewsForGameId";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { useReviews } from "#@/components/review/hooks/useReviews";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { useTrendingReviews } from "#@/components/statistics/hooks/useTrendingReviews";
import { cn, getPageAsOffset } from "#@/util";
import { useTranslation } from "@repo/locales";
import { Review, StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import { useState } from "react";

/**
 * Server-side ordering of the community list. `trending` reads the review
 * rankings (`statisticsControllerFindRankingsV1`, popular, all-time); the other
 * two use the `orderBy` of `GET /v1/reviews/game/{id}`.
 */
export type GameReviewsSort = "trending" | "recent" | "rating";

const PAGE_SIZE = 7;

const SORT_ORDER_BY: Record<
  Exclude<GameReviewsSort, "trending">,
  TReviewsOrderBy
> = {
  recent: { createdAt: "DESC" },
  rating: { rating: "DESC" },
};

export interface GameInfoReviewListProps {
  gameId: number;
  /** Deep link (`?reviewId=`): opened in a modal and pinned atop "Em alta". */
  targetReviewId?: string;
  className?: string;
}

/**
 * "Avaliações da comunidade" of the game page: sort tags, the review cards
 * (the viewer's own review is shown above, outside this list) and the numeric
 * pagination.
 */
export function GameInfoReviewList({
  gameId,
  targetReviewId,
  className,
}: GameInfoReviewListProps) {
  const { t, i18n } = useTranslation();
  const [sort, setSort] = useState<GameReviewsSort>("trending");
  const [page, setPage] = useState(1);

  const actor = useUserId();
  const ownReviewQuery = useReviewForUserIdAndGameId(actor, gameId);
  const ownReviewId = actor ? ownReviewQuery.data?.id : undefined;

  const offset = getPageAsOffset(page, PAGE_SIZE);
  const isTrending = sort === "trending";

  const trendingQuery = useTrendingReviews(
    {
      period: StatisticsRankingsRequestDto.period.ALL,
      offset,
      limit: PAGE_SIZE,
      gameId,
      reviewId: targetReviewId,
      excludeOwn: true,
    },
    { enabled: isTrending },
  );

  const reviewsQuery = useReviewsForGameId(
    gameId,
    isTrending
      ? undefined
      : { offset, limit: PAGE_SIZE, orderBy: SORT_ORDER_BY[sort] },
    !isTrending,
  );

  const trendingReviewIds = isTrending
    ? trendingQuery.data?.items
        .map((item) => item.sourceId)
        .filter((id): id is string => typeof id === "string")
    : undefined;
  const reviewsByIdQuery = useReviews(
    trendingReviewIds?.length ? trendingReviewIds : undefined,
  );

  const scoreQuery = useReviewsScore(gameId);
  const totalReviews =
    scoreQuery.data?.distribution.total ??
    reviewsQuery.data?.pagination.totalItems ??
    0;
  const totalPages = Math.max(1, Math.ceil(totalReviews / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const loadedReviews: Review[] = isTrending
    ? (trendingReviewIds ?? [])
        .map((id) => reviewsByIdQuery.data?.find((review) => review.id === id))
        .filter((review): review is Review => review != undefined)
    : (reviewsQuery.data?.data ?? []);
  // The ranking already excludes the viewer and `orderBy` listings cannot, so
  // drop the own review here in every mode: it is shown above the list.
  const reviews = ownReviewId
    ? loadedReviews.filter((review) => review.id !== ownReviewId)
    : loadedReviews;

  const isLoading = isTrending
    ? trendingQuery.isLoading ||
      (trendingReviewIds != undefined &&
        trendingReviewIds.length > 0 &&
        reviewsByIdQuery.isLoading)
    : reviewsQuery.isLoading;
  const isError = isTrending
    ? trendingQuery.isError || reviewsByIdQuery.isError
    : reviewsQuery.isError;

  const sortOptions: GameReviewSortOption<GameReviewsSort>[] = [
    {
      value: "trending",
      label: t("game.page.reviews.sort.trending"),
    },
    {
      value: "recent",
      label: t("game.page.reviews.sort.recent"),
    },
    {
      value: "rating",
      label: t("game.page.reviews.sort.rating"),
    },
  ];

  const locale = i18n.resolvedLanguage || i18n.language || "en";

  const handleSortChange = (value: GameReviewsSort) => {
    setSort(value);
    setPage(1);
  };

  const renderContent = () => {
    if (isLoading) {
      return <CenteredLoading className={"my-6"} />;
    }

    if (isError) {
      return (
        <CenteredErrorMessage message={t("game.page.reviews.loadFailed")} />
      );
    }

    if (reviews.length === 0) {
      return (
        <p className="py-4 text-center text-[13px] text-dimmed-2">
          {t("game.page.reviews.empty")}
        </p>
      );
    }

    return reviews.map((review) => (
      <GameReviewCard key={review.id} review={review} />
    ));
  };

  return (
    <section
      className={cn("flex w-full min-w-0 flex-col gap-3", className)}
      data-slot="game-review-list"
    >
      <ReviewListItemModal reviewId={targetReviewId} />

      {/* Figma: title 18 semibold + caption 12 dimmed, filter chips right
          aligned on desktop and stacked under the title on mobile. */}
      <header className="flex w-full flex-col gap-2 pt-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-[18px] leading-6 font-semibold text-foreground">
            {t("game.page.reviews.title")}
          </h2>
          {totalReviews > 0 && (
            <p className="hidden text-[12px] leading-4 text-dimmed-1 lg:block">
              {t("game.page.reviews.caption", {
                count: totalReviews,
                label: new Intl.NumberFormat(locale).format(totalReviews),
                order: t(`game.page.reviews.order.${sort}`),
              })}
            </p>
          )}
        </div>
        <GameInfoReviewSortTabs
          options={sortOptions}
          value={sort}
          onChange={handleSortChange}
          label={t("game.page.reviews.sortLabel")}
        />
      </header>

      <div className="flex w-full min-w-0 flex-col gap-3">
        {renderContent()}
      </div>

      {!isLoading && !isError && (
        <GameReviewPagination
          page={currentPage}
          totalPages={totalPages}
          onChange={setPage}
          className="pt-0 lg:pt-1"
        />
      )}
    </section>
  );
}
