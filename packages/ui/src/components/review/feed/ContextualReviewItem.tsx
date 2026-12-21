import { useState, type ReactNode } from "react";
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
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { UserRoleBadge } from "#@/components/user-role/UserRoleBadge";
import { ReviewListItemDropdownButton } from "#@/components/review/view/ReviewListItemDropdownButton";
import { useItemStatistics } from "#@/components/statistics/hooks/useItemStatistics";
import { useUserLike } from "#@/components/statistics/hooks/useUserLike";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { ContentTranslationToggle } from "#@/components/translation/view/ContentTranslationToggle";
import { cn, Link } from "#@/util";
import { hasReviewCaptureMarker } from "#@/components/review/captures/reviewCaptureContentModel";
import styles from "./ContextualReviews.module.css";
import { getFeedCoverSrc } from "./feedImage";
import {
  getFeedLocale,
  getRelativeReviewTime,
  getReviewDisplayText,
} from "./feedModel";
import { getReviewAuthorContextText } from "./contextualReviewModel";
import { ContextualReviewBody } from "./ContextualReviewBody";
import { ReviewFeedComments } from "./ReviewFeedComments";

export interface ContextualReviewItemProps {
  item: ReviewFeedItemDto;
  context: "game" | "profile";
  layout: "web" | "mobile";
  onFocused?: (item: ReviewFeedItemDto) => void;
  onOpenAuthorSheet?: (item: ReviewFeedItemDto) => void;
  onOpenGameSheet?: (item: ReviewFeedItemDto) => void;
  onOpenCommentsSheet?: (item: ReviewFeedItemDto) => void;
  onEditStart?: () => void;
}

function AuthorControl({
  item,
  layout,
  isOwn,
  onOpenAuthorSheet,
  className,
  slot,
  children,
  ariaLabel,
}: {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
  isOwn: boolean;
  onOpenAuthorSheet?: (item: ReviewFeedItemDto) => void;
  className?: string;
  slot: string;
  children: ReactNode;
  ariaLabel?: string;
}) {
  const profileHref = `/profile/${item.profileUserId}`;
  if (!isOwn && layout === "mobile" && onOpenAuthorSheet) {
    return (
      <button
        type={"button"}
        className={cn(styles.authorControl, styles.buttonReset, className)}
        data-slot={slot}
        aria-label={ariaLabel}
        onClick={() => onOpenAuthorSheet(item)}
      >
        {children}
      </button>
    );
  }
  return (
    <Link
      href={profileHref}
      className={cn(styles.authorControl, className)}
      data-slot={slot}
      aria-label={ariaLabel}
    >
      {children}
    </Link>
  );
}

function GameCoverControl({
  item,
  onOpenGameSheet,
  className,
  slot = "contextual-review-cover",
  imageClassName,
  imageSize = ImageSize.COVER_SMALL_2X,
}: {
  item: ReviewFeedItemDto;
  onOpenGameSheet?: (item: ReviewFeedItemDto) => void;
  className?: string;
  slot?: string;
  imageClassName?: string;
  imageSize?: ImageSize;
}) {
  const { t } = useTranslation();
  const gameHref = `/game/${item.gameId}?tab=reviews`;
  const src = getFeedCoverSrc(item.game.cover, imageSize);
  const image = (
    <img
      src={src}
      alt={item.game.name}
      loading={"lazy"}
      decoding={"async"}
      className={imageClassName}
      onError={(event) => {
        event.currentTarget.src = "/img/game_placeholder.jpeg";
      }}
    />
  );
  if (onOpenGameSheet) {
    return (
      <button
        type={"button"}
        className={cn(styles.coverControl, className)}
        data-slot={slot}
        aria-label={t("reviews.feed.actions.openGamePanel", {
          game: item.game.name,
        })}
        onClick={() => onOpenGameSheet(item)}
      >
        {image}
      </button>
    );
  }
  return (
    <Link
      href={gameHref}
      className={cn(styles.coverControl, className)}
      data-slot={slot}
    >
      {image}
    </Link>
  );
}

function ContextualReviewActions({
  item,
  layout,
  commentsOpen,
  onToggleComments,
  onOpenCommentsSheet,
}: {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
  commentsOpen: boolean;
  onToggleComments: () => void;
  onOpenCommentsSheet?: (item: ReviewFeedItemDto) => void;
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
  const commentsCount =
    statisticsQuery.data?.commentsCount ?? item.statistics.commentsCount ?? 0;
  const commentLabel =
    commentsCount > 0
      ? t("reviews.feed.actions.comments", { count: commentsCount })
      : t("reviews.feed.actions.comment");
  const opensSheet = layout === "mobile" && !!onOpenCommentsSheet;

  return (
    <div
      className={cn(
        styles.actions,
        layout === "mobile" && styles.mobileActions,
      )}
      data-slot={"contextual-review-actions"}
    >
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
        aria-expanded={opensSheet ? undefined : commentsOpen}
        onClick={() => {
          if (opensSheet && onOpenCommentsSheet) {
            onOpenCommentsSheet(item);
            return;
          }
          onToggleComments();
        }}
        data-slot={"review-feed-comment-button"}
      >
        <IconMessage2 size={18} aria-hidden />
        <span>{commentLabel}</span>
      </button>
    </div>
  );
}

export function ContextualReviewItem({
  item,
  context,
  layout,
  onFocused,
  onOpenAuthorSheet,
  onOpenGameSheet,
  onOpenCommentsSheet,
  onEditStart,
}: ContextualReviewItemProps) {
  const { t, i18n } = useTranslation();
  const userId = useUserId();
  const profileQuery = useUserProfile(item.profileUserId, {
    enabled: context === "game",
  });
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: item.id,
    content: item.content,
    authorId: item.profileUserId,
  });
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const timeLabel = getRelativeReviewTime(item.createdAt, locale, t);
  const isOwn = !!userId && userId === item.profileUserId;
  // Media-only content still has no body to show; capture markers and
  // hydrated captures do count as review content.
  const hasText = getReviewDisplayText(item.content).length > 0;
  const hasCaptures =
    hasReviewCaptureMarker(item.content) || (item.captures?.length ?? 0) > 0;
  const hasContent = hasText || hasCaptures;
  const displayHtml = translation.content ?? item.content;
  const username = item.profile?.username ?? item.profile?.slug ?? "";
  const gameHref = `/game/${item.gameId}?tab=reviews`;
  const contextText = getReviewAuthorContextText(
    item,
    locale,
    t,
    context,
    layout === "mobile",
  );
  const [commentsOpen, setCommentsOpen] = useState(false);
  const authorSheetLabel =
    context === "game" && layout === "mobile" && !isOwn && onOpenAuthorSheet
      ? t("reviews.game.authorSheet.openProfilePanel", { username })
      : undefined;

  const visual =
    context === "game" ? (
      <AuthorControl
        item={item}
        layout={layout}
        isOwn={isOwn}
        onOpenAuthorSheet={onOpenAuthorSheet}
        className={cn(
          styles.avatarControl,
          layout === "mobile" && styles.compactAvatarControl,
        )}
        slot={"contextual-review-author-avatar"}
        ariaLabel={authorSheetLabel ?? username}
      >
        <UserAvatar
          userId={item.profileUserId}
          profile={item.profile}
          name={username}
          size={layout === "web" ? 56 : 40}
          radius={"xl"}
        />
      </AuthorControl>
    ) : (
      <GameCoverControl
        item={item}
        onOpenGameSheet={onOpenGameSheet}
        className={
          layout === "web" ? styles.coverWebControl : styles.coverMobileControl
        }
        imageClassName={layout === "web" ? styles.coverWeb : styles.coverMobile}
        slot={"contextual-review-cover"}
        imageSize={
          layout === "web" ? ImageSize.COVER_BIG_2X : ImageSize.COVER_SMALL_2X
        }
      />
    );

  const name =
    context === "game" ? (
      <AuthorControl
        item={item}
        layout={layout}
        isOwn={isOwn}
        onOpenAuthorSheet={onOpenAuthorSheet}
        className={layout === "web" ? styles.identityName : styles.compactName}
        slot={"contextual-review-author-name"}
      >
        {username}
      </AuthorControl>
    ) : (
      <Link
        href={gameHref}
        className={layout === "web" ? styles.identityTitle : styles.compactName}
        data-slot={"contextual-review-title"}
      >
        {item.game.name}
      </Link>
    );

  const roleBadge =
    context === "game" ? (
      <UserRoleBadge roles={profileQuery.data?.roles} />
    ) : null;

  const time = timeLabel ? (
    <span
      className={layout === "web" ? styles.identityTime : styles.compactTime}
      data-slot={"contextual-review-time"}
    >
      {timeLabel}
    </span>
  ) : null;

  const starsContext =
    layout === "web" ? (
      <div className={styles.starsContextRow}>
        <GameStarRating
          value={item.rating}
          size={18}
          className={"gap-[2.25px]"}
        />
        {contextText && (
          <p
            className={styles.contextLine}
            data-slot={"contextual-review-context"}
          >
            {contextText}
          </p>
        )}
      </div>
    ) : (
      <div className={styles.compactContextRow}>
        <GameStarRating
          value={item.rating}
          size={15}
          className={cn("gap-[1.875px]", styles.compactStars)}
        />
        {contextText && (
          <p
            className={styles.compactContext}
            data-slot={"contextual-review-context"}
          >
            {contextText}
          </p>
        )}
      </div>
    );

  const reviewActionsLabel = username
    ? t("reviews.feed.actions.reviewActions", { username })
    : t("common.actions");
  const menu = (
    <div
      className={cn(styles.menu, layout === "mobile" && styles.compactMenu)}
      data-slot={"contextual-review-menu"}
    >
      <ReviewListItemDropdownButton
        review={item}
        compact={layout === "mobile"}
        onEditStart={isOwn ? onEditStart : undefined}
        ariaLabel={reviewActionsLabel}
      />
    </div>
  );

  const body = hasContent ? (
    <ContextualReviewBody
      content={displayHtml}
      layout={layout}
      translation={translation}
      captures={item.captures ?? []}
      captureStatuses={item.captureStatuses ?? []}
    />
  ) : null;

  const translationToggle = hasContent ? (
    <ContentTranslationToggle
      translation={translation}
      className={styles.translationToggle}
    />
  ) : null;

  const actions = (
    <ContextualReviewActions
      item={item}
      layout={layout}
      commentsOpen={commentsOpen}
      onToggleComments={() => setCommentsOpen((previous) => !previous)}
      onOpenCommentsSheet={onOpenCommentsSheet}
    />
  );

  const articleProps = {
    "data-review-id": item.id,
    "data-slot": "contextual-review-item",
    "data-context": context,
    "data-layout": layout,
    "data-has-content": hasContent ? "true" : "false",
    onMouseEnter: () => onFocused?.(item),
    onFocus: () => onFocused?.(item),
  } as const;

  if (layout === "web") {
    return (
      <article {...articleProps}>
        <div className={styles.row}>
          <aside
            className={styles.identity}
            data-slot={"contextual-review-identity"}
          >
            {visual}
            {context === "game" ? (
              <div className={styles.identityNameRow}>
                {name}
                {roleBadge}
              </div>
            ) : (
              name
            )}
            {time}
          </aside>
          <div className={styles.content}>
            <header
              className={styles.header}
              data-slot={"contextual-review-header"}
            >
              {starsContext}
              {menu}
            </header>
            {body}
            {translationToggle}
            {actions}
          </div>
        </div>
        {commentsOpen && (
          <ReviewFeedComments reviewId={item.id} layout={layout} />
        )}
      </article>
    );
  }

  return (
    <article {...articleProps}>
      <header
        className={styles.compactHeader}
        data-slot={"contextual-review-header"}
      >
        {visual}
        <div className={styles.compactText}>
          <div className={styles.compactNameRow}>
            {name}
            {roleBadge}
            {time}
          </div>
          {starsContext}
        </div>
        {menu}
      </header>
      {body}
      {translationToggle}
      {actions}
      {commentsOpen && (
        <ReviewFeedComments reviewId={item.id} layout={layout} />
      )}
    </article>
  );
}
