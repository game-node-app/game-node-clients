import { useTranslation } from "@repo/locales";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import {
  FindAllCommentsDto,
  FindTranslationsRequestDto,
} from "@repo/wrapper/server";
import { useInfiniteComments } from "#@/components/comment/hooks/useInfiniteComments";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { ContentTranslationToggle } from "#@/components/translation/view/ContentTranslationToggle";
import { sheetModalStyles } from "#@/components/general/sheetModalStyles";
import { cn, Modal } from "#@/util";
import styles from "./ReviewFeed.module.css";
import { formatFeedRating, getReviewDisplayText } from "./feedModel";
import {
  ReviewCommentComposer,
  ReviewCommentsThread,
} from "./ReviewFeedComments";

export interface ReviewCommentsSheetProps {
  opened: boolean;
  onClose: () => void;
  reviewId: string;
  review?: ReviewFeedItemDto | null;
  /** Alias for `review`, convenient when a page holds a feed item. */
  item?: ReviewFeedItemDto | null;
  context?: "game" | "profile";
}

export function ReviewCommentsSheet({
  opened,
  onClose,
  reviewId,
  review,
  item,
  context = "game",
}: ReviewCommentsSheetProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const commentsQuery = useInfiniteComments({
    sourceId: reviewId,
    sourceType: FindAllCommentsDto.sourceType.REVIEW,
    enabled: opened,
  });
  const summaryItem = review ?? item ?? null;
  const excerptTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: summaryItem?.id ?? reviewId,
    content: summaryItem?.content,
    authorId: summaryItem?.profileUserId,
    enabled: opened,
  });
  const title =
    commentsQuery.totalItems > 0
      ? t("reviews.comments.sheetTitle", {
          count: commentsQuery.totalItems,
        })
      : t("reviews.comments.sheetTitleEmpty");

  const summaryLabel = (() => {
    if (!summaryItem) return "";
    if (context === "profile") return summaryItem.game?.name ?? "";
    return summaryItem.profile?.username ?? summaryItem.profile?.slug ?? "";
  })();
  const rating = summaryItem?.rating ?? 0;
  const ratingText = formatFeedRating(rating, language);
  const starsLabel = summaryItem
    ? t("reviews.comments.starsLabel", { count: rating, rating: ratingText })
    : "";
  const excerpt = summaryItem
    ? getReviewDisplayText(excerptTranslation.content ?? summaryItem.content)
    : "";

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (
      !commentsQuery.hasNextPage ||
      commentsQuery.isFetchingNextPage ||
      commentsQuery.isFetchNextPageError
    ) {
      return;
    }
    const element = event.currentTarget;
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 80) {
      void commentsQuery.fetchNextPage();
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      dialogLabel={title}
      withCloseButton={false}
      padding={0}
      breakpoints={[0.9, 1]}
      initialBreakpoint={0.9}
      expandToScroll
      styles={{
        ...sheetModalStyles,
        content: { ...sheetModalStyles.content, height: "90dvh" },
      }}
    >
      <div className={styles.commentsSheet} data-slot={"review-comments-sheet"}>
        <div className={styles.commentsSheetHeader}>
          <h2
            className={styles.commentsSheetTitle}
            data-slot={"review-comments-sheet-title"}
          >
            {title}
          </h2>
        </div>
        {summaryItem && (
          <div
            className={styles.commentsSheetSummary}
            data-slot={"review-comments-sheet-summary"}
          >
            <p className={styles.commentsSheetSummaryMeta}>
              {summaryLabel ? `${summaryLabel} · ${starsLabel}` : starsLabel}
            </p>
            {excerpt && (
              <p className={styles.commentsSheetExcerpt}>{excerpt}</p>
            )}
            {excerpt && (
              <ContentTranslationToggle
                translation={excerptTranslation}
                className={styles.commentsSheetTranslation}
              />
            )}
            <div className={styles.commentsSheetDivider} aria-hidden />
          </div>
        )}
        <div
          className={styles.commentsSheetBody}
          onScroll={handleScroll}
          data-slot={"review-comments-sheet-body"}
        >
          <ReviewCommentsThread query={commentsQuery} />
        </div>
        <div className={styles.commentsSheetComposer}>
          <ReviewCommentComposer
            reviewId={reviewId}
            className={cn(
              styles.commentEditorBox,
              styles.commentsSheetComposerBox,
            )}
          />
        </div>
      </div>
    </Modal>
  );
}
