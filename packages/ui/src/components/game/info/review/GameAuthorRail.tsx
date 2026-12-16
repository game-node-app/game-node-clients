import type { MouseEvent as ReactMouseEvent } from "react";
import { useTranslation } from "@repo/locales";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { getFeedCoverSrc } from "#@/components/review/feed/feedImage";
import {
  formatFeedShortDate,
  getFeedLocale,
} from "#@/components/review/feed/feedModel";
import { cn, Link } from "#@/util";
import styles from "./GameReviews.module.css";

export interface GameAuthorRailProps {
  item: ReviewFeedItemDto | null;
  layout?: "web" | "mobile";
  onLinkClick?: (
    href: string,
    event: ReactMouseEvent<HTMLAnchorElement>,
  ) => void;
  className?: string;
}

export function GameAuthorRail({
  item,
  layout = "web",
  onLinkClick,
  className,
}: GameAuthorRailProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const otherReviews = (item?.focus?.otherReviews ?? []).slice(0, 3);

  if (!item || otherReviews.length === 0) return null;

  const username = item.profile?.username ?? item.profile?.slug ?? "";
  const profileHref = `/profile/${item.profileUserId}`;
  const linkClick = (href: string) =>
    onLinkClick
      ? (event: ReactMouseEvent<HTMLAnchorElement>) => onLinkClick(href, event)
      : undefined;

  return (
    <section
      className={cn(styles.authorRail, className)}
      data-layout={layout}
      data-slot="game-author-rail"
    >
      <div className={styles.authorRailHeader}>
        <h3 className={styles.authorRailTitle}>
          {t("reviews.feed.focus.moreFrom", { username })}
        </h3>
        <Link
          href={profileHref}
          className={styles.authorRailProfileLink}
          data-slot="game-author-rail-profile-link"
          onClick={linkClick(profileHref)}
        >
          {t("reviews.feed.focus.viewProfile")}
        </Link>
      </div>
      <div className={styles.authorRailList}>
        {otherReviews.map((review) => {
          const otherHref = `/game/${review.game.id}?tab=reviews&reviewId=${review.id}`;
          const date = formatFeedShortDate(new Date(review.createdAt), locale);
          const kind = review.hasContent
            ? t("reviews.feed.focus.withText")
            : t("reviews.feed.focus.scoreOnly");
          return (
            <Link
              key={review.id}
              href={otherHref}
              className={styles.authorRailItem}
              data-slot="game-author-rail-item"
              onClick={linkClick(otherHref)}
            >
              <img
                src={getFeedCoverSrc(
                  review.game.cover,
                  ImageSize.COVER_SMALL_2X,
                )}
                alt={review.game.name}
                loading="lazy"
                decoding="async"
                className={styles.authorRailCover}
                onError={(event) => {
                  event.currentTarget.src = "/img/game_placeholder.jpeg";
                }}
              />
              <div className={styles.authorRailBody}>
                <p className={styles.authorRailGameTitle}>{review.game.name}</p>
                <GameStarRating
                  value={review.rating}
                  size={14}
                  className={cn(styles.authorRailStars, "gap-[1.75px]")}
                />
                <p className={styles.authorRailMeta}>
                  {date} · {kind}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
