import { useState } from "react";
import { useTranslation } from "@repo/locales";
import {
  StatisticsSourceRequestDto,
  type ReviewFeedItemDto,
} from "@repo/wrapper/server";
import { IconHeart, IconHeartFilled, IconMessage2 } from "@tabler/icons-react";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { ReviewListItemDropdownButton } from "#@/components/review/view/ReviewListItemDropdownButton";
import { ReviewFeedComments } from "#@/components/review/feed/ReviewFeedComments";
import { ContextualReviewBody } from "#@/components/review/feed/ContextualReviewBody";
import { getReviewAuthorContextText } from "#@/components/review/feed/contextualReviewModel";
import {
  getFeedLocale,
  getReviewDisplayText,
} from "#@/components/review/feed/feedModel";
import { useItemStatistics } from "#@/components/statistics/hooks/useItemStatistics";
import { useUserLike } from "#@/components/statistics/hooks/useUserLike";
import { Modal } from "#@/util";
import styles from "./GameReviews.module.css";
import { GameInfoReviewEditorView } from "./editor/GameInfoReviewEditorView";

export interface GameOwnReviewBlockProps {
  gameId: number;
  gameName?: string;
  ownReview: ReviewFeedItemDto | null;
  layout: "web" | "mobile";
  onOpenCommentsSheet?: (item: ReviewFeedItemDto) => void;
}

export function GameOwnReviewBlock({
  gameId,
  gameName,
  ownReview,
  layout,
  onOpenCommentsSheet,
}: GameOwnReviewBlockProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const [editorOpened, setEditorOpened] = useState(false);
  const [addModalOpened, setAddModalOpened] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const collectionEntryQuery = useOwnCollectionEntryForGameId(gameId);

  const reviewId = ownReview?.id ?? "";
  const [likesCount, isLiked, toggleLike] = useUserLike({
    sourceId: reviewId,
    sourceType: StatisticsSourceRequestDto.sourceType.REVIEW,
    initialStatistics: ownReview?.statistics,
  });
  const statisticsQuery = useItemStatistics(
    reviewId,
    StatisticsSourceRequestDto.sourceType.REVIEW,
  );

  const openEditor = () => {
    if (ownReview != null) {
      setEditorOpened(true);
      return;
    }
    if (collectionEntryQuery.isPending) {
      return;
    }
    if (collectionEntryQuery.data != undefined) {
      setEditorOpened(true);
    } else {
      setAddModalOpened(true);
    }
  };

  const renderReview = (review: ReviewFeedItemDto) => {
    const username = review.profile?.username ?? review.profile?.slug ?? "";
    const hasContent = getReviewDisplayText(review.content).length > 0;
    const contextText = getReviewAuthorContextText(
      review,
      locale,
      t,
      "game",
      true,
    );
    const commentsCount =
      statisticsQuery.data?.commentsCount ?? review.statistics.commentsCount;

    return (
      <>
        <header className={styles.ownHeader}>
          <UserAvatar
            userId={review.profileUserId}
            profile={review.profile}
            name={username}
            size={40}
            radius="xl"
          />
          <div className={styles.ownHeaderText}>
            <h3 className={styles.ownTitle} data-slot="game-own-review-title">
              {t("reviews.game.ownReview.title")}
            </h3>
            <div className={styles.ownMeta}>
              <GameStarRating
                value={review.rating}
                size={15}
                className="gap-[1.875px]"
              />
              {contextText && (
                <p
                  className={styles.ownContext}
                  data-slot="game-own-review-context"
                >
                  {contextText}
                </p>
              )}
            </div>
          </div>
          <div className={styles.ownMenu}>
            <ReviewListItemDropdownButton
              review={review}
              compact={layout === "mobile"}
              onEditStart={openEditor}
              ariaLabel={
                username
                  ? t("reviews.feed.actions.reviewActions", { username })
                  : undefined
              }
            />
          </div>
        </header>

        {hasContent && (
          <ContextualReviewBody
            content={review.content}
            layout="mobile"
            slot="game-own-review-text"
          />
        )}

        <div className={styles.ownActions}>
          <button
            type="button"
            className={styles.actionButton}
            data-slot="game-own-review-like"
            data-liked={isLiked}
            aria-pressed={isLiked}
            onClick={() => toggleLike()}
          >
            {isLiked ? (
              <IconHeartFilled size={18} aria-hidden />
            ) : (
              <IconHeart size={18} aria-hidden />
            )}
            <span>
              {likesCount > 0
                ? t("reviews.game.ownReview.likes", {
                    count: likesCount,
                  })
                : t("reviews.feed.actions.like")}
            </span>
          </button>
          <button
            type="button"
            className={styles.actionButton}
            data-slot="game-own-review-comments"
            aria-expanded={layout === "web" ? commentsOpen : undefined}
            onClick={() => {
              if (layout === "mobile") {
                onOpenCommentsSheet?.(review);
                return;
              }
              setCommentsOpen((previous) => !previous);
            }}
          >
            <IconMessage2 size={18} aria-hidden />
            <span>
              {commentsCount > 0
                ? t("reviews.feed.actions.comments", {
                    count: commentsCount,
                  })
                : t("reviews.feed.actions.comment")}
            </span>
          </button>
        </div>

        <button
          type="button"
          className={styles.ownEditButton}
          data-slot="game-own-review-edit"
          onClick={openEditor}
        >
          {t("reviews.game.ownReview.edit")}
        </button>

        {layout === "web" && commentsOpen && (
          <ReviewFeedComments reviewId={review.id} layout="web" />
        )}
      </>
    );
  };

  const renderEmpty = () => (
    <div className={styles.ownEmpty}>
      <h3 className={styles.ownEmptyTitle}>
        {t("reviews.game.ownReview.emptyTitle", {
          game: gameName ?? "",
        })}
      </h3>
      <p className={styles.ownEmptyBody}>
        {t("reviews.game.ownReview.emptyBody")}
      </p>
      <button
        type="button"
        className={styles.ownEmptyAction}
        data-slot="game-own-review-start"
        disabled={collectionEntryQuery.isPending}
        onClick={openEditor}
      >
        {t("reviews.game.ownReview.emptyAction")}
      </button>
    </div>
  );

  return (
    <>
      <div
        className={styles.ownReview}
        data-slot="game-own-review"
        data-state={ownReview ? "review" : "empty"}
      >
        {ownReview ? renderReview(ownReview) : renderEmpty()}
      </div>

      <Modal
        opened={editorOpened}
        onClose={() => setEditorOpened(false)}
        title={t("review.titles.yourReview")}
        size="xl"
      >
        {editorOpened &&
          (collectionEntryQuery.data != undefined ? (
            <GameInfoReviewEditorView
              gameId={gameId}
              onSaved={() => setEditorOpened(false)}
            />
          ) : (
            <CenteredLoading />
          ))}
      </Modal>

      <CollectionEntryEditModal
        opened={addModalOpened}
        onClose={() => setAddModalOpened(false)}
        gameId={gameId}
      />
    </>
  );
}
