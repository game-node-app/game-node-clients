import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import type { Editor } from "@tiptap/core";
import { useTranslation } from "@repo/locales";
import {
  CommentService,
  CreateCommentDto,
  FindAllCommentsDto,
} from "@repo/wrapper/server";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CommentEditor } from "#@/components/comment/editor/CommentEditor";
import { useInfiniteComments } from "#@/components/comment/hooks/useInfiniteComments";
import type { UserComment } from "#@/components/comment/types";
import { invalidateCommentSourceQueries } from "#@/components/comment/util/invalidateCommentQueries";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { UserRoleBadge } from "#@/components/user-role/UserRoleBadge";
import { createErrorNotification, Link } from "#@/util";
import styles from "./ReviewFeed.module.css";
import { getFeedLocale, getRelativeReviewTime } from "./feedModel";

export interface ReviewFeedCommentsProps {
  reviewId: string;
  layout?: "web" | "mobile";
}

export function FeedCommentRow({ comment }: { comment: UserComment }) {
  const { t, i18n } = useTranslation();
  const profileQuery = useUserProfile(comment.profileUserId);
  const username = profileQuery.data?.username ?? "";
  const locale = getFeedLocale(i18n.resolvedLanguage || i18n.language || "en");
  const time = getRelativeReviewTime(comment.createdAt, locale, t);

  return (
    <div className={styles.commentRow} data-slot={"review-feed-comment"}>
      <Link
        href={`/profile/${comment.profileUserId}`}
        aria-label={username || t("reviews.feed.comments.profile")}
        className={"shrink-0 no-underline"}
      >
        <UserAvatar
          userId={comment.profileUserId}
          profile={profileQuery.data}
          size={28}
          radius={"xl"}
        />
      </Link>
      <div className={styles.commentContent}>
        <div className={styles.commentHeader}>
          <Link
            href={`/profile/${comment.profileUserId}`}
            className={styles.commentAuthor}
          >
            {username}
          </Link>
          <UserRoleBadge roles={profileQuery.data?.roles} />
          <span className={styles.commentTime}>{time}</span>
        </div>
        <RichTextContent
          content={comment.content}
          className={styles.commentText}
        />
      </div>
    </div>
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
        <FeedCommentRow key={comment.id} comment={comment} />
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

export interface ReviewCommentComposerProps {
  reviewId: string;
  className?: string;
}

export function ReviewCommentComposer({
  reviewId,
  className,
}: ReviewCommentComposerProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const queryClient = useQueryClient();
  const editorRef = useRef<Editor | null>(null);
  const [hasContent, setHasContent] = useState(false);

  const createComment = useMutation({
    mutationFn: async ({
      reviewId: submittedReviewId,
      content,
    }: {
      reviewId: string;
      content: string;
    }) => {
      await CommentService.commentControllerCreateV1({
        sourceId: submittedReviewId,
        sourceType: CreateCommentDto.sourceType.REVIEW,
        content,
      });
    },
    onSuccess: (_data, variables) => {
      invalidateCommentSourceQueries(
        queryClient,
        FindAllCommentsDto.sourceType.REVIEW,
        variables.reviewId,
      );
      editorRef.current?.commands.clearContent();
      setHasContent(false);
      notifications.show({
        color: "green",
        message: t("comment.messages.submitted"),
      });
    },
    onError: createErrorNotification,
  });

  const submit = () => {
    const editor = editorRef.current;
    if (!reviewId || !editor || editor.isDestroyed || editor.isEmpty) return;
    createComment.mutate({ reviewId, content: editor.getHTML() });
  };

  if (!userId) {
    return (
      <button
        type={"button"}
        className={className ?? styles.commentLoginButton}
        onClick={() => void redirectToAuth()}
        data-slot={"review-comment-login"}
      >
        {t("reviews.feed.comments.loginToComment")}
      </button>
    );
  }

  return (
    <div
      className={className ?? styles.commentEditorBox}
      data-slot={"review-comment-composer"}
    >
      <div className={styles.commentEditorWrapper}>
        <CommentEditor
          placeholderText={t("reviews.feed.comments.placeholder")}
          onCreate={(props) => {
            editorRef.current = props.editor;
          }}
          onUpdate={({ editor }) => {
            setHasContent(!editor.isEmpty);
          }}
        />
      </div>
      <button
        type={"button"}
        className={styles.commentSubmitButton}
        onClick={submit}
        disabled={!hasContent || createComment.isPending}
      >
        {t("reviews.feed.comments.submit")}
      </button>
    </div>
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
  );
}
