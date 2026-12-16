import type { MouseEvent } from "react";
import { useTranslation } from "@repo/locales";
import type { ReviewFeedSummaryBucketDto } from "@repo/wrapper/server";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import styles from "./ReviewFeed.module.css";
import {
  formatFeedRating,
  getFeedLocale,
  REVIEW_FEED_RATINGS,
} from "./feedModel";

const COVER_IMAGE_SIZES = [ImageSize.THUMB, ImageSize.COVER_SMALL] as const;

function getCoverSrc(
  cover:
    | {
        url?: string | null;
      }
    | null
    | undefined,
) {
  const raw = cover?.url ?? undefined;
  if (!raw) return "/img/game_placeholder.jpeg";
  return (
    getSafeSizedImageUrl(raw, COVER_IMAGE_SIZES[0]) ??
    getSafeSizedImageUrl(raw, COVER_IMAGE_SIZES[1]) ??
    raw
  );
}

export interface RatingRulerProps {
  layout: "web" | "mobile";
  summary: { buckets: ReviewFeedSummaryBucketDto[] } | null | undefined;
  activeRating: number | undefined;
  onToggleRating: (rating: number) => void;
  onCoverClick?: (reviewId: string, rating: number) => void;
}

export function RatingRuler({
  layout,
  summary,
  activeRating,
  onToggleRating,
  onCoverClick,
}: RatingRulerProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const bucketsByRating = new Map(
    (summary?.buckets ?? []).map((bucket) => [bucket.rating, bucket]),
  );
  const filtered = activeRating != null;

  return (
    <div
      className={styles.ruler}
      role="group"
      aria-label={t("reviews.feed.ruler.label")}
      data-layout={layout}
    >
      {REVIEW_FEED_RATINGS.map((rating) => {
        const bucket = bucketsByRating.get(rating);
        const count = bucket?.count ?? 0;
        const covers = (bucket?.covers ?? []).slice(0, 9);
        const empty = count === 0;
        const active = activeRating === rating;
        const dimmed = filtered && !active;
        const ratingText = formatFeedRating(rating, language);
        const ratingLabel = t("reviews.feed.ruler.rating", {
          rating: ratingText,
        });
        const countLabel = t("reviews.feed.ruler.count", { count });
        const ariaLabel = `${ratingLabel}, ${countLabel}`;

        const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
          if (onCoverClick) {
            const target = event.target as HTMLElement | null;
            const coverEl = target?.closest<HTMLElement>(
              "[data-ruler-review-id]",
            );
            const reviewId = coverEl?.dataset.rulerReviewId;
            if (reviewId) {
              event.stopPropagation();
              onCoverClick(reviewId, rating);
              return;
            }
          }
          if (empty) return;
          onToggleRating(rating);
        };

        return (
          <button
            key={rating}
            type="button"
            className={styles.rulerColumn}
            disabled={empty}
            aria-pressed={active}
            aria-label={ariaLabel}
            data-rating={rating}
            data-active={active}
            data-dimmed={dimmed}
            onClick={handleClick}
          >
            <span className={styles.rulerCovers} aria-hidden>
              {covers.map((cover) => (
                <span
                  key={cover.reviewId}
                  className={styles.rulerCover}
                  data-ruler-review-id={cover.reviewId}
                  title={`${cover.username} · ${cover.game.name}`}
                  aria-label={`${cover.username} · ${cover.game.name}`}
                >
                  <img
                    src={getCoverSrc(cover.game.cover)}
                    alt={""}
                    loading={"lazy"}
                    decoding={"async"}
                    className={styles.rulerCoverImg}
                    onError={(event) => {
                      event.currentTarget.src = "/img/game_placeholder.jpeg";
                    }}
                  />
                </span>
              ))}
            </span>
            <span className={styles.rulerBaseline} aria-hidden />
            <span className={styles.rulerLabels}>
              <span className={styles.rulerRating}>{ratingText}</span>
              {count > 0 && (
                <span className={styles.rulerCount}>
                  {new Intl.NumberFormat(locale).format(count)}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function RatingRulerSkeleton({ layout }: { layout: "web" | "mobile" }) {
  return (
    <div
      className={styles.rulerSkeleton}
      data-layout={layout}
      aria-hidden={"true"}
    >
      {REVIEW_FEED_RATINGS.map((rating) => (
        <div key={rating} className={styles.rulerSkeletonColumn}>
          <div className={styles.rulerSkeletonCovers} />
          <div className={styles.rulerSkeletonLine} />
          <div className={styles.rulerSkeletonLabel} />
        </div>
      ))}
    </div>
  );
}
