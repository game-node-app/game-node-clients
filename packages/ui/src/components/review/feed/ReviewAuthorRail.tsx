import type { MouseEvent as ReactMouseEvent } from "react";
import { useTranslation } from "@repo/locales";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { cn, Link } from "#@/util";
import { getFeedCoverSrc } from "./feedImage";
import { formatFeedShortDate, getFeedLocale } from "./feedModel";
import styles from "./ReviewAuthorRail.module.css";

export interface ReviewAuthorRailProps {
  item: ReviewFeedItemDto | null;
  layout?: "web" | "mobile";
  onLinkClick?: (
    href: string,
    event: ReactMouseEvent<HTMLAnchorElement>,
  ) => void;
  className?: string;
}

/** Other reviews by the focused review's author, shared by every review feed. */
export function ReviewAuthorRail({
  item,
  layout = "web",
  onLinkClick,
  className,
}: ReviewAuthorRailProps) {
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
      data-slot="review-author-rail"
    >
      <div className={styles.authorRailHeader}>
        <h3 className={styles.authorRailTitle}>
          {t("reviews.feed.focus.moreFrom", { username })}
        </h3>
        <Link
          href={profileHref}
          className={styles.authorRailProfileLink}
          data-slot="review-author-rail-profile-link"
          onClick={linkClick(profileHref)}
        >
          {t("reviews.feed.focus.viewProfile")}
        </Link>
      </div>
      <div
        className={styles.authorRailList}
        data-slot="review-author-rail-list"
      >
        {otherReviews.map((review) => {
          const otherHref = `/game/${review.game.id}?tab=reviews`;
          const date = formatFeedShortDate(new Date(review.createdAt), locale);
          const kind = review.hasContent
            ? t("reviews.feed.focus.withText")
            : t("reviews.feed.focus.scoreOnly");
          return (
            <Link
              key={review.id}
              href={otherHref}
              className={styles.authorRailItem}
              data-slot="review-author-rail-item"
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
