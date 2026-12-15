import type { Ref } from "react";
import { useTranslation } from "@repo/locales";
import type { ReviewFeedSummaryDto } from "@repo/wrapper/server";
import styles from "./ReviewFeed.module.css";
import {
  COLLAPSED_RATING_BAR_HEIGHT,
  formatFeedRating,
  REVIEW_FEED_RATINGS,
  type ReviewFeedTab,
} from "./feedModel";

export interface ReviewFeedToolbarProps {
  layout: "web" | "mobile";
  tab: ReviewFeedTab;
  onTabChange: (tab: ReviewFeedTab) => void;
  withContent: boolean;
  onWithContentChange: (checked: boolean) => void;
  scrolled: boolean;
  summary: ReviewFeedSummaryDto | null | undefined;
  activeRating: number | undefined;
  focusedRating: number | undefined;
  onToggleRating: (rating: number) => void;
  isSignedIn: boolean;
  toolbarRef?: Ref<HTMLDivElement>;
}

export function ReviewFeedToolbar({
  layout,
  tab,
  onTabChange,
  withContent,
  onWithContentChange,
  scrolled,
  summary,
  activeRating,
  focusedRating,
  onToggleRating,
  isSignedIn,
  toolbarRef,
}: ReviewFeedToolbarProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const focusedBucket =
    focusedRating != null ? Math.round(focusedRating * 2) / 2 : undefined;
  const bucketsByRating = new Map(
    (summary?.buckets ?? []).map((bucket) => [bucket.rating, bucket]),
  );
  const tabs: ReviewFeedTab[] = isSignedIn
    ? ["recent", "trending", "following"]
    : ["recent", "trending"];

  return (
    <div
      ref={toolbarRef}
      className={styles.toolbar}
      data-layout={layout}
      data-scrolled={scrolled}
      data-slot={"review-feed-toolbar"}
    >
      <div
        className={styles.toolbarTabs}
        role={"tablist"}
        aria-label={t("reviews.feed.tabs.label")}
      >
        {tabs.map((item) => (
          <button
            key={item}
            type={"button"}
            role={"tab"}
            aria-selected={tab === item}
            className={styles.tabButton}
            data-tab={item}
            data-active={tab === item}
            onClick={() => onTabChange(item)}
          >
            {t(`reviews.feed.tabs.${item}`)}
          </button>
        ))}
      </div>

      <div className={styles.toolbarCenter}>
        {layout === "web" && scrolled && summary && (
          <div className={styles.collapsedBars}>
            <span className={styles.collapsedBarLabel}>
              {formatFeedRating(0.5, language)}
            </span>
            {REVIEW_FEED_RATINGS.map((rating) => {
              const bucket = bucketsByRating.get(rating);
              const count = bucket?.count ?? 0;
              const ratingText = formatFeedRating(rating, language);
              const countLabel = t("reviews.feed.ruler.count", { count });
              const ariaLabel = `${t("reviews.feed.ruler.rating", {
                rating: ratingText,
              })}, ${countLabel}`;
              const active = focusedBucket === rating;
              const dimmed = activeRating != null && activeRating !== rating;
              const height = COLLAPSED_RATING_BAR_HEIGHT[rating] ?? 4;

              return (
                <button
                  key={rating}
                  type={"button"}
                  className={styles.collapsedBarButton}
                  disabled={count === 0}
                  aria-label={ariaLabel}
                  aria-pressed={activeRating === rating}
                  data-rating={rating}
                  data-active={active}
                  data-dimmed={dimmed}
                  onClick={() => onToggleRating(rating)}
                >
                  <span
                    className={styles.collapsedBar}
                    style={{ height: `${height}px` }}
                    aria-hidden
                  />
                </button>
              );
            })}
            <span className={styles.collapsedBarLabel}>
              {formatFeedRating(5, language)}
            </span>
          </div>
        )}
      </div>

      <div className={styles.toolbarRight}>
        <button
          type={"button"}
          role={"switch"}
          aria-checked={withContent}
          className={styles.switchButton}
          data-checked={withContent}
          onClick={() => onWithContentChange(!withContent)}
        >
          <span className={styles.switchTrack} aria-hidden>
            <span className={styles.switchKnob} />
          </span>
          <span className={styles.switchLabelWeb}>
            {t("reviews.feed.filters.withContentWeb")}
          </span>
          <span className={styles.switchLabelCompact}>
            {t("reviews.feed.filters.withContentMobile")}
          </span>
        </button>
      </div>
    </div>
  );
}
