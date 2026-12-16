import { useEffect, useRef, useState, type Ref } from "react";
import { useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  StatisticsSourceRequestDto,
  type ReviewFeedItemDto,
} from "@repo/wrapper/server";
import { IconHeart, IconHeartFilled, IconMessage2 } from "@tabler/icons-react";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { ReviewListItemDropdownButton } from "#@/components/review/view/ReviewListItemDropdownButton";
import { useItemStatistics } from "#@/components/statistics/hooks/useItemStatistics";
import { useUserLike } from "#@/components/statistics/hooks/useUserLike";
import {
  useContentTranslation,
  type ContentTranslationState,
} from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn, Link } from "#@/util";
import styles from "./ReviewFeed.module.css";
import { getFeedCoverSrc } from "./feedImage";
import {
  formatFeedHours,
  getFeedLocale,
  getRelativeReviewTime,
  getReviewDisplayText,
  getReviewVariant,
} from "./feedModel";
import { ReviewFeedComments } from "./ReviewFeedComments";

export interface ReviewFeedItemProps {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
  itemRef?: Ref<HTMLElement>;
  onOpenFocus?: (item: ReviewFeedItemDto) => void;
  onFocused?: (item: ReviewFeedItemDto) => void;
}

function useFeedTranslation(item: ReviewFeedItemDto) {
  const { t, i18n } = useTranslation();
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: item.id,
    content: item.content,
    authorId: item.profileUserId,
  });
  const timeLabel = getRelativeReviewTime(
    item.createdAt,
    getFeedLocale(i18n.resolvedLanguage || i18n.language || "en"),
    t,
  );
  return { translation, timeLabel };
}

function ReviewContextLine({
  item,
  className,
}: {
  item: ReviewFeedItemDto;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const context = item.authorContext;
  if (!context) return null;

  const parts: string[] = [];
  if (context.playtimeSeconds != null && context.playtimeSeconds > 0) {
    const hours = Math.max(1, Math.round(context.playtimeSeconds / 3600));
    parts.push(
      t("reviews.feed.context.hours", {
        hours: formatFeedHours(hours, locale),
      }),
    );
  }
  if (context.status) {
    parts.push(t(`reviews.feed.status.${context.status}`));
  }
  if (context.platform) {
    parts.push(context.platform);
  }
  if (parts.length === 0) return null;

  return (
    <p
      className={cn(styles.contextLine, className)}
      data-slot={"review-feed-context"}
    >
      {parts.join(" · ")}
    </p>
  );
}

function ReviewHeader({
  item,
  layout,
  timeLabel,
}: {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
  timeLabel: string;
}) {
  const { t } = useTranslation();
  const username = item.profile?.username ?? item.profile?.slug ?? "";

  return (
    <header className={styles.reviewHeader}>
      <div className={styles.reviewAuthorRow}>
        <Link
          href={`/profile/${item.profileUserId}`}
          className={styles.reviewAuthorLink}
        >
          <UserAvatar
            userId={item.profileUserId}
            profile={item.profile}
            name={username}
            size={layout === "web" ? 32 : 24}
            radius={"xl"}
          />
          <span className={styles.reviewAuthorName}>{username}</span>
        </Link>
        {timeLabel && <span className={styles.reviewTime}>{timeLabel}</span>}
      </div>
      <div className={styles.reviewMenu}>
        <ReviewListItemDropdownButton
          review={item}
          compact={layout === "mobile"}
          ariaLabel={
            username
              ? t("reviews.feed.actions.reviewActions", { username })
              : undefined
          }
        />
      </div>
    </header>
  );
}

function FeedCover({
  item,
  layout,
  onOpenFocus,
  className,
}: {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
  onOpenFocus?: (item: ReviewFeedItemDto) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const src = getFeedCoverSrc(item.game.cover, ImageSize.COVER_BIG_2X);
  const img = (
    <img
      src={src}
      alt={item.game.name}
      loading={"lazy"}
      decoding={"async"}
      className={className}
      onError={(event) => {
        event.currentTarget.src = "/img/game_placeholder.jpeg";
      }}
    />
  );
  if (layout === "mobile" && onOpenFocus) {
    return (
      <button
        type={"button"}
        className={styles.reviewCoverButton}
        aria-label={t("reviews.feed.actions.openGamePanel", {
          game: item.game.name,
        })}
        onClick={() => onOpenFocus(item)}
      >
        {img}
      </button>
    );
  }
  return img;
}

function FeedActions({
  item,
  commentsOpen,
  onToggleComments,
}: {
  item: ReviewFeedItemDto;
  commentsOpen: boolean;
  onToggleComments: () => void;
}) {
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const statisticsQuery = useItemStatistics(
    item.id,
    StatisticsSourceRequestDto.sourceType.REVIEW,
  );
  const [, isLiked, toggleLike] = useUserLike({
    sourceId: item.id,
    sourceType: StatisticsSourceRequestDto.sourceType.REVIEW,
  });
  const commentsCount = statisticsQuery.data?.commentsCount ?? 0;
  const commentLabel =
    commentsCount > 0
      ? t("reviews.feed.actions.comments", { count: commentsCount })
      : t("reviews.feed.actions.comment");

  return (
    <div className={styles.reviewActions}>
      <button
        type={"button"}
        className={styles.actionButton}
        data-liked={isLiked}
        aria-pressed={isLiked}
        onClick={async () => {
          if (!userId) {
            void redirectToAuth();
            return;
          }
          toggleLike();
        }}
      >
        {isLiked ? (
          <IconHeartFilled size={18} aria-hidden />
        ) : (
          <IconHeart size={18} aria-hidden />
        )}
        <span>{t("reviews.feed.actions.like")}</span>
      </button>
      <button
        type={"button"}
        className={styles.actionButton}
        aria-expanded={commentsOpen}
        onClick={onToggleComments}
        data-slot={"review-feed-comment-button"}
      >
        <IconMessage2 size={18} aria-hidden />
        <span>{commentLabel}</span>
      </button>
    </div>
  );
}

function ExpandableReviewBody({
  content,
  translation,
  layout,
}: {
  content: string | null | undefined;
  translation: ContentTranslationState;
  layout: "web" | "mobile";
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const inner = body.querySelector<HTMLElement>(".ProseMirror");
    if (!inner) return;

    const measure = () => {
      if (expanded) return;
      setCanExpand(inner.scrollHeight > inner.clientHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [content, expanded, layout]);

  const clampClass =
    layout === "web" ? styles.reviewClamp6 : styles.reviewClamp7;

  return (
    <div className={styles.reviewBodyBlock}>
      <div
        ref={bodyRef}
        className={cn(
          styles.reviewBody,
          !expanded && styles.reviewClamp,
          !expanded && clampClass,
        )}
        data-slot={"review-feed-body"}
      >
        <ContentTranslationSwap translation={translation}>
          <RichTextContent content={content} />
        </ContentTranslationSwap>
      </div>
      {canExpand && !expanded && (
        <button
          type={"button"}
          className={styles.continueButton}
          onClick={() => setExpanded(true)}
        >
          {t("reviews.feed.actions.continueReading")}
        </button>
      )}
    </div>
  );
}

function ScoreOnlyCardContent({
  item,
  layout,
  onOpenFocus,
}: {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
  onOpenFocus?: (item: ReviewFeedItemDto) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = getFeedLocale(i18n.resolvedLanguage || i18n.language || "en");
  const username = item.profile?.username ?? "";
  const time = getRelativeReviewTime(item.createdAt, locale, t);
  const coverSrc = getFeedCoverSrc(item.game.cover, ImageSize.COVER_SMALL_2X);
  const gameHref = `/game/${item.gameId}?tab=reviews&reviewId=${item.id}`;
  const coverImg = (
    <img
      src={coverSrc}
      alt={item.game.name}
      loading={"lazy"}
      decoding={"async"}
      onError={(event) => {
        event.currentTarget.src = "/img/game_placeholder.jpeg";
      }}
    />
  );

  return (
    <>
      {layout === "mobile" && onOpenFocus ? (
        <button
          type={"button"}
          className={cn(styles.scoreCardCover, styles.reviewCoverButton)}
          aria-label={t("reviews.feed.actions.openGamePanel", {
            game: item.game.name,
          })}
          onClick={() => onOpenFocus(item)}
        >
          {coverImg}
        </button>
      ) : (
        <div className={styles.scoreCardCover}>{coverImg}</div>
      )}
      <div className={styles.scoreCardBody}>
        <Link href={gameHref} className={styles.scoreCardTitle}>
          {item.game.name}
        </Link>
        <GameStarRating
          value={item.rating}
          size={14}
          className={cn(styles.scoreCardStars, "gap-[1.75px]")}
        />
        <p className={styles.scoreCardMeta}>
          <Link href={`/profile/${item.profileUserId}`}>{username}</Link>
          {time ? ` · ${time}` : ""}
        </p>
      </div>
    </>
  );
}

export function ReviewScoreOnlyGroup({
  items,
  layout,
  registerItemRef,
  onOpenFocus,
}: {
  items: ReviewFeedItemDto[];
  layout: "web" | "mobile";
  registerItemRef?: (id: string) => Ref<HTMLElement>;
  onOpenFocus?: (item: ReviewFeedItemDto) => void;
}) {
  const { t } = useTranslation();
  return (
    <section
      className={styles.scoreGroup}
      aria-label={t("reviews.feed.scoreOnly.title")}
      data-slot={"review-feed-score-group"}
    >
      <div className={styles.scoreGroupLabel}>
        <h3 className={styles.scoreGroupTitle}>
          {t("reviews.feed.scoreOnly.title")}
        </h3>
        <p className={styles.scoreGroupDescription}>
          {t("reviews.feed.scoreOnly.description", { count: items.length })}
        </p>
      </div>
      <div className={styles.scoreGroupItems}>
        {items.map((item) => (
          <article
            key={item.id}
            ref={registerItemRef?.(item.id)}
            className={styles.scoreCard}
            data-review-id={item.id}
          >
            <ScoreOnlyCardContent
              item={item}
              layout={layout}
              onOpenFocus={onOpenFocus}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

export function ReviewFeedItem({
  item,
  layout,
  itemRef,
  onOpenFocus,
  onFocused,
}: ReviewFeedItemProps) {
  const { translation, timeLabel } = useFeedTranslation(item);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const variant = getReviewVariant(item);
  const displayHtml = translation.content ?? item.content;
  const displayText = getReviewDisplayText(displayHtml);
  const gameHref = `/game/${item.gameId}?tab=reviews&reviewId=${item.id}`;
  const handleFocus = () => onFocused?.(item);

  if (variant === "scoreOnly") {
    return (
      <article
        ref={itemRef}
        className={cn(styles.scoreCard, styles.scoreCardSingle)}
        data-review-id={item.id}
        onMouseEnter={handleFocus}
      >
        <ScoreOnlyCardContent
          item={item}
          layout={layout}
          onOpenFocus={onOpenFocus}
        />
      </article>
    );
  }

  if (variant === "phrase") {
    return (
      <article
        ref={itemRef}
        data-review-id={item.id}
        onMouseEnter={handleFocus}
      >
        <div className={styles.phraseMain}>
          <ReviewHeader item={item} layout={layout} timeLabel={timeLabel} />
          <p className={styles.phraseText}>
            <ContentTranslationSwap translation={translation} inline>
              {displayText}
            </ContentTranslationSwap>
          </p>
          {layout === "web" ? (
            <>
              <Link href={gameHref} className={styles.phraseGame}>
                {item.game.name}
              </Link>
              <div className={styles.phraseMeta}>
                <GameStarRating
                  value={item.rating}
                  size={18}
                  className={"gap-[2.25px]"}
                />
                <ReviewContextLine item={item} />
              </div>
            </>
          ) : (
            <div className={styles.mobileTextTop}>
              <FeedCover
                item={item}
                layout={layout}
                onOpenFocus={onOpenFocus}
                className={styles.mobilePhraseCover}
              />
              <div className={styles.mobileHeadingCol}>
                <Link href={gameHref} className={styles.mobileReviewTitle}>
                  {item.game.name}
                </Link>
                <GameStarRating
                  value={item.rating}
                  size={15}
                  className={cn(styles.mobileStarsRow, "gap-[1.875px]")}
                />
                <ReviewContextLine
                  item={item}
                  className={styles.mobileContextLine}
                />
              </div>
            </div>
          )}
          <ContentTranslationToggle
            translation={translation}
            className={styles.reviewTranslationToggle}
          />
          <FeedActions
            item={item}
            commentsOpen={commentsOpen}
            onToggleComments={() => setCommentsOpen((previous) => !previous)}
          />
        </div>
        {commentsOpen && <ReviewFeedComments reviewId={item.id} />}
      </article>
    );
  }

  if (layout === "web") {
    return (
      <article
        ref={itemRef}
        data-review-id={item.id}
        onMouseEnter={handleFocus}
      >
        <div className={styles.reviewMain}>
          <div className={styles.reviewCoverWrap}>
            <FeedCover
              item={item}
              layout={layout}
              className={styles.reviewCover}
            />
          </div>
          <div className={styles.reviewContent}>
            <ReviewHeader item={item} layout={layout} timeLabel={timeLabel} />
            <h2 className={styles.reviewTitle}>
              <Link href={gameHref}>{item.game.name}</Link>
            </h2>
            <div className={styles.reviewRatingContext}>
              <GameStarRating
                value={item.rating}
                size={18}
                className={"gap-[2.25px]"}
              />
              <ReviewContextLine item={item} />
            </div>
            <ExpandableReviewBody
              content={displayHtml}
              translation={translation}
              layout={layout}
            />
            <ContentTranslationToggle
              translation={translation}
              className={styles.reviewTranslationToggle}
            />
            <FeedActions
              item={item}
              commentsOpen={commentsOpen}
              onToggleComments={() => setCommentsOpen((previous) => !previous)}
            />
          </div>
        </div>
        {commentsOpen && <ReviewFeedComments reviewId={item.id} />}
      </article>
    );
  }

  return (
    <article ref={itemRef} data-review-id={item.id} onMouseEnter={handleFocus}>
      <ReviewHeader item={item} layout={layout} timeLabel={timeLabel} />
      <div className={styles.mobileTextTop}>
        <FeedCover
          item={item}
          layout={layout}
          onOpenFocus={onOpenFocus}
          className={styles.mobileCover}
        />
        <div className={styles.mobileHeadingCol}>
          <Link href={gameHref} className={styles.mobileReviewTitle}>
            {item.game.name}
          </Link>
          <GameStarRating
            value={item.rating}
            size={15}
            className={cn(styles.mobileStarsRow, "gap-[1.875px]")}
          />
          <ReviewContextLine item={item} className={styles.mobileContextLine} />
        </div>
      </div>
      <ExpandableReviewBody
        content={displayHtml}
        translation={translation}
        layout={layout}
      />
      <ContentTranslationToggle
        translation={translation}
        className={styles.reviewTranslationToggle}
      />
      <FeedActions
        item={item}
        commentsOpen={commentsOpen}
        onToggleComments={() => setCommentsOpen((previous) => !previous)}
      />
      {commentsOpen && <ReviewFeedComments reviewId={item.id} />}
    </article>
  );
}
