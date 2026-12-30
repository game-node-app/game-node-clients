import { Skeleton, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  Review,
  StatisticsRankingsRequestDto,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import { IconStar, IconStarFilled } from "@tabler/icons-react";
import { useQueries } from "@tanstack/react-query";
import { TRENDING_SHELF_RELATIONS } from "#@/components/explore/util/trendingShelf";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSafeSizedImageUrl,
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useGame } from "#@/components/game/hooks/useGame";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import {
  extractHomeV5ReviewExcerpt,
  getHomeV5StarStates,
} from "#@/components/home/v5/main/mainModel";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { reviewOptions } from "#@/components/review/hooks/useReview";
import { ItemLikesButton } from "#@/components/statistics/input/ItemLikesButton";
import { useTrendingReviews } from "#@/components/statistics/hooks/useTrendingReviews";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";
import { cn, Link } from "#@/util";

/** One large review and two beside it. */
const REVIEWS = 3;
const GRID = "grid grid-cols-1 gap-3 lg:grid-cols-5 lg:grid-rows-2";
const FEATURED_CELL = "min-h-72 lg:col-span-3 lg:row-span-2";
const SIDE_CELL = "lg:col-span-2";

const Stars = ({ rating }: { rating: number }) => (
  <span
    className={"inline-flex items-center gap-0.5"}
    aria-label={`${rating.toFixed(1)} / 5`}
  >
    {getHomeV5StarStates(rating).map((filled, index) => {
      const Icon = filled ? IconStarFilled : IconStar;
      return (
        <Icon
          key={index}
          size={14}
          color={"var(--gn-status-warning-text)"}
          aria-hidden
        />
      );
    })}
  </span>
);

const ReviewQuote = ({
  review,
  featured,
}: {
  review: Review;
  featured: boolean;
}) => {
  const { data: profile } = useUserProfile(review.profileUserId);
  const { data: game } = useGame(review.gameId, {
    relations: TRENDING_SHELF_RELATIONS,
  });
  const excerpt = extractHomeV5ReviewExcerpt(review.content);

  const cover = game
    ? getSafeSizedImageUrl(getCoverUrl(game), ImageSize.COVER_BIG)
    : undefined;
  const art =
    featured && game
      ? (getGameArtUrl(game, ImageSize.FULL_HD) ??
        getSizedImageUrl(getCoverUrl(game), ImageSize.FULL_HD))
      : undefined;
  const href = `/game/${review.gameId}?tab=reviews`;

  return (
    <article
      className={cn(
        "relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-xl p-4",
        featured ? FEATURED_CELL : cn(SIDE_CELL, "bg-paper-8"),
      )}
      style={featured ? { backgroundColor: "var(--gn-media-fade)" } : undefined}
    >
      {featured && (
        <>
          {art && (
            <img
              src={art}
              alt={""}
              loading={"lazy"}
              decoding={"async"}
              className={
                "pointer-events-none absolute inset-0 h-full w-full object-cover"
              }
            />
          )}
          <div
            aria-hidden
            className={
              "pointer-events-none absolute inset-0 bg-media-content-scrim"
            }
          />
        </>
      )}
      <div
        className={cn(
          "relative flex items-center justify-between gap-3",
          featured && "media-ink",
        )}
      >
        <Link
          href={`/profile/${review.profileUserId}`}
          className={cn(
            "flex min-w-0 items-center gap-2 rounded-md no-underline focus-visible:outline-2 focus-visible:outline-focus",
            !featured && "text-foreground",
          )}
        >
          <UserAvatar userId={review.profileUserId} size={36} radius={"xl"} />
          <span className={"truncate text-sm font-semibold"}>
            {profile?.username}
          </span>
        </Link>
        <Stars rating={review.rating} />
      </div>
      <div
        className={cn("relative flex flex-col gap-3", featured && "media-ink")}
      >
        <Link
          href={href}
          className={cn(
            "rounded-md no-underline focus-visible:outline-2 focus-visible:outline-focus",
            !featured && "text-foreground",
          )}
        >
          <p
            className={cn(
              "m-0",
              featured
                ? "line-clamp-4 text-xl font-semibold leading-snug sm:text-2xl"
                : "line-clamp-3 text-sm",
            )}
          >
            “{excerpt}”
          </p>
        </Link>
        <div className={"flex items-center justify-between gap-3"}>
          <Link
            href={href}
            className={cn(
              "flex min-w-0 items-center gap-2 no-underline",
              !featured && "text-muted",
            )}
          >
            {cover && (
              <img
                src={cover}
                alt={""}
                loading={"lazy"}
                decoding={"async"}
                className={"h-10 w-8 shrink-0 rounded-sm object-cover"}
              />
            )}
            <span className={"truncate text-sm"}>{game?.name}</span>
          </Link>
          <ItemLikesButton
            sourceId={review.id}
            sourceType={StatisticsSourceRequestDto.sourceType.REVIEW}
            icon={"heart"}
            size={"lg"}
            w={"auto"}
            miw={36}
            px={6}
            {...(featured ? { c: "var(--gn-media-text)" } : {})}
          />
        </div>
      </div>
    </article>
  );
};

/** What people wrote lately: one review in the spotlight, two as quotes. */
const ExploreReviewWall = () => {
  const { t } = useTranslation();
  const trendingQuery = useTrendingReviews({
    period: StatisticsRankingsRequestDto.period.MONTH,
    offset: 0,
    limit: 10,
  });
  const reviewIds = [
    ...new Set(
      (trendingQuery.data?.items ?? [])
        .map((item) => item?.sourceId)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];
  const reviewQueries = useQueries({
    queries: reviewIds.map((id) => reviewOptions(id)),
  });

  const isLoading =
    trendingQuery.isLoading || reviewQueries.some((query) => query.isLoading);
  // star-only reviews have nothing to quote
  const reviews = reviewQueries
    .flatMap(({ data }) =>
      data && extractHomeV5ReviewExcerpt(data.content).length > 0 ? [data] : [],
    )
    .slice(0, REVIEWS);

  if (!isLoading && reviews.length === 0) return null;

  return (
    <section className={"flex w-full min-w-0 flex-col gap-3"}>
      <Text fw={700} size={"xl"}>
        {t("home.trendingReviews")}
      </Text>
      <div className={GRID}>
        {isLoading ? (
          <>
            <Skeleton className={FEATURED_CELL} h={"auto"} />
            <Skeleton className={SIDE_CELL} h={150} />
            <Skeleton className={SIDE_CELL} h={150} />
          </>
        ) : (
          reviews.map((review, index) => (
            <ReviewQuote
              key={review.id}
              review={review}
              featured={index === 0}
            />
          ))
        )}
      </div>
    </section>
  );
};

export { ExploreReviewWall };
