import { Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { CreateCommentDto, FindAllCommentsDto } from "@repo/wrapper/server";
import { CommentEditorView } from "#@/components/comment/editor/CommentEditorView";
import { useInfiniteComments } from "#@/components/comment/hooks/useInfiniteComments";
import type { UserComment } from "#@/components/comment/types";
import { CommentsThreadListView } from "#@/components/comment/view/CommentsThreadListView";
import { CommentsView } from "#@/components/comment/view/CommentsView";
import styles from "./ReviewFeed.module.css";

export interface ReviewFeedCommentsProps {
  reviewId: string;
  layout?: "web" | "mobile";
}

export function FeedCommentRow({
  comment,
  reviewId = "",
}: {
  comment: UserComment;
  reviewId?: string;
}) {
  return (
    <CommentsThreadListView
      comment={comment}
      sourceId={reviewId}
      sourceType={CreateCommentDto.sourceType.REVIEW}
      dataSlot={"review-feed-comment"}
    />
  );
}

export type ReviewCommentsQuery = ReturnType<typeof useInfiniteComments>;

export interface ReviewCommentsThreadProps {
  query: ReviewCommentsQuery;
  className?: string;
}

export function ReviewCommentsThread({
  query,
  className,
}: ReviewCommentsThreadProps) {
  const { t } = useTranslation();
  const { comments, isLoading, isError, hasNextPage, isFetchingNextPage } =
    query;
  // ["comments", "cursor", sourceType, sourceId, limit]
  const reviewId = String(query.queryKey[3]);

  return (
    <div
      className={className ?? styles.commentsList}
      data-slot={"review-feed-comments-list"}
    >
      {isLoading &&
        Array.from({ length: 2 }, (_, index) => (
          <div key={index} className={styles.commentRow}>
            <Skeleton height={28} circle width={28} />
            <div className={styles.commentContent}>
              <Skeleton height={14} width={120} radius={"sm"} />
              <Skeleton height={14} width={"70%"} radius={"sm"} mt={6} />
            </div>
          </div>
        ))}
      {isError && !isLoading && (
        <div
          className={styles.commentsLoadMoreError}
          role={"alert"}
          data-slot={"review-comments-error"}
        >
          <p className={styles.commentsLoadMoreErrorText}>
            {t("comment.messages.fetchError")}
          </p>
          <button
            type={"button"}
            className={styles.commentsToggleButton}
            onClick={() => void query.refetch()}
          >
            {t("actions.retry")}
          </button>
        </div>
      )}
      {!isLoading && !isError && comments.length === 0 && (
        <p className={styles.commentTime}>{t("reviews.feed.comments.empty")}</p>
      )}
      {comments.map((comment) => (
        <FeedCommentRow
          key={comment.id}
          comment={comment}
          reviewId={reviewId}
        />
      ))}
      {query.isFetchNextPageError && (
        <div
          className={styles.commentsLoadMoreError}
          role={"alert"}
          data-slot={"review-comments-load-more-error"}
        >
          <p className={styles.commentsLoadMoreErrorText}>
            {t("reviews.comments.loadMoreError")}
          </p>
          <button
            type={"button"}
            className={styles.commentsToggleButton}
            onClick={() => void query.fetchNextPage()}
          >
            {t("actions.retry")}
          </button>
        </div>
      )}
      {hasNextPage && !isLoading && !query.isFetchNextPageError && (
        <button
          type={"button"}
          className={styles.commentsToggleButton}
          disabled={isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
          data-slot={"review-comments-load-more"}
        >
          {t("reviews.comments.loadMore")}
        </button>
      )}
    </div>
  );
}

export function ReviewCommentComposer({ reviewId }: { reviewId: string }) {
  return (
    <CommentEditorView
      sourceId={reviewId}
      sourceType={CreateCommentDto.sourceType.REVIEW}
      sticky={false}
    />
  );
}

export function ReviewFeedComments({
  reviewId,
  layout,
}: ReviewFeedCommentsProps) {
  const { t } = useTranslation();
  const commentsQuery = useInfiniteComments({
    sourceId: reviewId,
    sourceType: FindAllCommentsDto.sourceType.REVIEW,
  });

  return (
    <CommentsView>
    <section
      className={[
        styles.commentsPanel,
        layout === "mobile" ? styles.commentsPanelMobile : undefined,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={t("reviews.feed.comments.title")}
      data-slot={"review-feed-comments"}
    >
      <ReviewCommentsThread query={commentsQuery} />
      <ReviewCommentComposer reviewId={reviewId} />
    </section>
    </CommentsView>
  );
}
