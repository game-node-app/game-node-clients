import { useTranslation } from "@repo/locales";
import type { ReviewScoreDistribution } from "@repo/wrapper/server";
import { IconStarFilled } from "@tabler/icons-react";
import { cn } from "#@/util";
import {
  formatFeedNumber,
  formatFeedRatingRange,
  formatFeedScore,
  getFeedLocale,
} from "#@/components/review/feed/feedModel";
import styles from "./GameReviews.module.css";

const RATING_ROWS = [5, 4, 3, 2, 1] as const;

type RatingKey = "1" | "2" | "3" | "4" | "5";

export interface GameRatingFilterProps {
  distribution?: ReviewScoreDistribution | null;
  total?: number;
  median?: number | null;
  activeRating?: number | null;
  onToggleRating?: (rating: number) => void;
  onClear?: () => void;
  layout?: "web" | "mobile";
  showHeader?: boolean;
  className?: string;
}

function getRatingCount(
  distribution: ReviewScoreDistribution | null | undefined,
  rating: number,
) {
  if (!distribution) return 0;
  return distribution[String(rating) as RatingKey] ?? 0;
}

export function GameRatingFilter({
  distribution,
  total,
  median,
  activeRating,
  onToggleRating,
  onClear,
  layout = "web",
  showHeader = true,
  className,
}: GameRatingFilterProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const computedTotal =
    distribution?.total ??
    RATING_ROWS.reduce(
      (sum, rating) => sum + getRatingCount(distribution, rating),
      0,
    );
  const resolvedTotal = total ?? computedTotal;
  const hasSelection = activeRating != null;
  const formattedMedian =
    median != null ? formatFeedScore(median, locale) : null;

  return (
    <div
      className={cn(styles.ratingFilter, className)}
      data-layout={layout}
      data-slot="game-rating-filter"
    >
      {showHeader && (
        <div className={styles.filterHeader}>
          <h3 className={styles.filterTitle}>
            {t("reviews.game.ratingsFilter.title")}
          </h3>
          {hasSelection ? (
            <button
              type="button"
              className={styles.clearButton}
              data-slot="game-rating-filter-clear"
              onClick={onClear}
            >
              {t("reviews.game.ratingsFilter.clear")}
            </button>
          ) : (
            resolvedTotal > 0 &&
            formattedMedian != null && (
              <span
                className={styles.filterMeta}
                data-slot="game-rating-filter-median"
              >
                {t("reviews.game.ratingsFilter.median", {
                  median: formattedMedian,
                })}
              </span>
            )
          )}
        </div>
      )}

      <div
        className={styles.ratingRows}
        role="group"
        aria-label={t("reviews.game.ratingsFilter.title")}
      >
        {RATING_ROWS.map((rating) => {
          const count = getRatingCount(distribution, rating);
          const percentage =
            resolvedTotal > 0 ? (count / resolvedTotal) * 100 : 0;
          const selected = activeRating === rating;
          const dimmed = hasSelection && !selected;
          const range = formatFeedRatingRange(rating, language);

          return (
            <button
              key={rating}
              type="button"
              className={styles.ratingRow}
              data-slot="game-rating-filter-row"
              data-rating={rating}
              data-state={selected ? "selected" : dimmed ? "dimmed" : undefined}
              aria-pressed={selected}
              aria-label={t("reviews.game.ratingsFilter.rowLabel", {
                rating,
                range,
                count,
              })}
              disabled={count === 0}
              onClick={() => onToggleRating?.(rating)}
            >
              <span className={styles.ratingNumber}>{rating}</span>
              <IconStarFilled
                size={14}
                aria-hidden
                className={styles.ratingStar}
              />
              <span className={styles.ratingRange} aria-hidden>
                {range}
              </span>
              <span
                className={styles.ratingTrack}
                data-slot="game-rating-filter-track"
                aria-hidden
              >
                <span
                  className={styles.ratingFill}
                  data-slot="game-rating-filter-fill"
                  style={{ width: `${percentage}%` }}
                />
              </span>
              <span className={styles.ratingCount}>
                {formatFeedNumber(count, locale)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
