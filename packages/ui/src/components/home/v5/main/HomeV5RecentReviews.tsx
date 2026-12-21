import { useTranslation } from "@repo/locales";
import {
  ActivityResponseDto as Activity,
  StatisticsSourceRequestDto,
  type Game,
} from "@repo/wrapper/server";
import { IconStar, IconStarFilled } from "@tabler/icons-react";
import { useLatestActivities } from "#@/components/activity/hooks/useLatestActivities";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { countReviewCaptureIds } from "#@/components/review/captures/reviewCaptureContentModel";
import { hasReviewContent } from "#@/components/review/util/hasReviewContent";
import { useItemStatistics } from "#@/components/statistics/hooks/useItemStatistics";
import { cn, Link } from "#@/util";
import {
  V5_SECTION_CONTENT_GAP,
  V5_WIDE_LIMITS,
  V5SectionHeader,
  useV5WideTier,
} from "../shared";
import { extractHomeV5ReviewExcerpt, getHomeV5StarStates } from "./mainModel";

/** Star-only reviews are common, so fetch more and show written ones first. */
const REVIEWS_FETCH_LIMIT = 20;

function ReviewCover({ game }: { game: Game | null | undefined }) {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  return (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      onError={onError}
      alt={""}
      loading={"lazy"}
      decoding={"async"}
      className={"h-[70px] w-[52px] shrink-0 rounded-sm object-cover"}
    />
  );
}

function ReviewStars({ rating }: { rating: number }) {
  const stars = getHomeV5StarStates(rating);

  return (
    <span
      className={"inline-flex shrink-0 items-center gap-px leading-none"}
      aria-label={`${rating.toFixed(1)} / 5`}
    >
      {stars.map((filled, index) =>
        filled ? (
          <IconStarFilled
            key={index}
            size={12}
            className={"text-brand-5"}
            aria-hidden
          />
        ) : (
          <IconStar
            key={index}
            size={12}
            className={"text-subtle"}
            aria-hidden
          />
        ),
      )}
    </span>
  );
}

function ReviewRow({ activity }: { activity: Activity }) {
  const { t } = useTranslation();
  const review = activity.review;
  const statistics = useItemStatistics(
    review?.id,
    StatisticsSourceRequestDto.sourceType.REVIEW,
  );

  if (!review) return null;

  const game = activity.game ?? review.game ?? null;
  const username = activity.profile?.username ?? review.profile?.username ?? "";
  const commentsCount = statistics.data?.commentsCount ?? 0;
  const excerpt = extractHomeV5ReviewExcerpt(review.content);
  const captureCount = Math.max(
    review.captures?.length ?? 0,
    countReviewCaptureIds(review.content),
  );
  const gameId = review.gameId ?? game?.id;
  const href = gameId != null ? `/game/${gameId}?tab=reviews` : undefined;

  const content = (
    <>
      <ReviewCover game={game} />
      <div className={"flex min-w-0 flex-1 flex-col gap-1.5"}>
        <div className={"flex min-w-0 items-center gap-2"}>
          <p
            className={
              "m-0 truncate text-[14px] font-semibold leading-[1.42] text-foreground"
            }
          >
            {game?.name ?? ""}
          </p>
          <ReviewStars rating={review.rating} />
        </div>
        {excerpt.length > 0 ? (
          <p
            className={
              "m-0 line-clamp-3 text-[13px] leading-[1.42] text-subtle"
            }
          >
            {excerpt}
          </p>
        ) : captureCount > 0 ? (
          <p
            className={
              "m-0 line-clamp-3 text-[13px] leading-[1.42] text-subtle"
            }
          >
            {t("reviews.captures.previewCount", { count: captureCount })}
          </p>
        ) : null}
        <p className={"m-0 truncate text-[12px] leading-[1.42] text-subtle"}>
          {commentsCount > 0
            ? t("home.v5.main.reviews.bylineComments", {
                username,
                count: commentsCount,
              })
            : t("home.v5.main.reviews.bylineNoComments", { username })}
        </p>
      </div>
    </>
  );

  if (!href) {
    return (
      <article
        data-slot="home-v5-review"
        className={"flex min-w-0 items-start gap-3.5"}
      >
        {content}
      </article>
    );
  }

  return (
    <Link
      href={href}
      data-slot="home-v5-review"
      className={
        "group flex min-w-0 items-start gap-3.5 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      }
    >
      {content}
    </Link>
  );
}

/**
 * "Reviews recentes" (web main column of W1/W2/W3). Recent community reviews
 * in two rows (columns grow with the width tier) with the game cover, brand
 * stars, excerpt and comment byline; no like counts. Hidden when empty or
 * failing.
 */
export function HomeV5RecentReviews() {
  const { t } = useTranslation();
  const wideTier = useV5WideTier();
  const reviewLimit = V5_WIDE_LIMITS[wideTier].reviews;
  const activitiesQuery = useLatestActivities(
    undefined,
    0,
    REVIEWS_FETCH_LIMIT,
    Activity.type.REVIEW,
  );

  const recent = (activitiesQuery.data?.data ?? []).filter(
    (activity) => activity.review != null,
  );
  const isWritten = (activity: Activity) =>
    hasReviewContent(activity.review?.content);
  const reviews = [
    ...recent.filter(isWritten),
    ...recent.filter((activity) => !isWritten(activity)),
  ].slice(0, reviewLimit);

  if (
    activitiesQuery.isLoading ||
    activitiesQuery.isError ||
    reviews.length === 0
  ) {
    return null;
  }

  return (
    <section
      aria-label={t("home.v5.main.reviews.title")}
      data-slot="home-v5-recent-reviews"
      className={cn(
        "flex w-full flex-col overflow-hidden",
        V5_SECTION_CONTENT_GAP["web"],
      )}
    >
      <V5SectionHeader
        title={t("home.v5.main.reviews.title")}
        layout={"web"}
        actions={[
          {
            label: t("home.v5.main.reviews.seeAll"),
            href: "/reviews",
          },
        ]}
      />
      <div aria-hidden className={"h-px w-full bg-line"} />
      <div
        className={
          "grid w-full grid-cols-1 gap-x-9 gap-y-7 sm:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4"
        }
      >
        {reviews.map((activity) => (
          <ReviewRow key={activity.id} activity={activity} />
        ))}
      </div>
    </section>
  );
}
