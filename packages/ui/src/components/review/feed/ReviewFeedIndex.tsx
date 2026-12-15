import { useTranslation } from "@repo/locales";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import styles from "./ReviewFeed.module.css";

export interface ReviewFeedIndexGroup {
  key: string;
  label: string;
  items: ReviewFeedItemDto[];
}

export interface ReviewFeedIndexProps {
  groups: ReviewFeedIndexGroup[];
  focusedReviewId: string | undefined;
  onSelect: (item: ReviewFeedItemDto) => void;
}

export function ReviewFeedIndex({
  groups,
  focusedReviewId,
  onSelect,
}: ReviewFeedIndexProps) {
  const { t } = useTranslation();
  if (groups.length === 0) return null;

  return (
    <aside className={styles.indexRail} data-slot={"review-feed-index"}>
      <nav
        className={styles.indexNav}
        aria-label={t("reviews.feed.index.label")}
      >
        {groups.map((group) => (
          <div key={group.key} className={styles.indexGroup}>
            <p className={styles.indexGroupLabel}>{group.label}</p>
            {group.items.map((item) => {
              const active = item.id === focusedReviewId;
              const username =
                item.profile?.username ?? item.profile?.slug ?? "";
              return (
                <button
                  key={item.id}
                  type={"button"}
                  className={styles.indexItem}
                  aria-current={active ? "true" : undefined}
                  data-review-index-id={item.id}
                  onClick={() => onSelect(item)}
                >
                  <span className={styles.indexItemTitle}>
                    {item.game.name}
                  </span>
                  <span className={styles.indexItemMeta}>
                    <GameStarRating
                      value={item.rating}
                      size={12}
                      className={"gap-px"}
                    />
                    <span>{username}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className={styles.indexShortcuts}>
        <span className={styles.indexKeycap}>J</span>
        <span className={styles.indexKeycap}>K</span>
        <span>{t("reviews.feed.index.nextPrevious")}</span>
      </div>
    </aside>
  );
}
