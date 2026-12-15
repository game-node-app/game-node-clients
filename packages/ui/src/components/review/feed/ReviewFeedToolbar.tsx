import type { Ref } from "react";
import { useTranslation } from "@repo/locales";
import styles from "./ReviewFeed.module.css";
import { type ReviewFeedTab } from "./feedModel";

export interface ReviewFeedToolbarProps {
  layout: "web" | "mobile";
  tab: ReviewFeedTab;
  onTabChange: (tab: ReviewFeedTab) => void;
  withContent: boolean;
  onWithContentChange: (checked: boolean) => void;
  scrolled: boolean;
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
  isSignedIn,
  toolbarRef,
}: ReviewFeedToolbarProps) {
  const { t } = useTranslation();
  const tabs: ReviewFeedTab[] = isSignedIn
    ? ["recent", "trending", "following"]
    : ["recent", "trending"];

  return (
    <div
      ref={toolbarRef}
      className={styles.toolbar}
      data-layout={layout}
      data-scrolled={layout === "mobile" ? scrolled : undefined}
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
