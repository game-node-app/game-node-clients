import { useMemo, useRef, useState } from "react";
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
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { CommentEditor } from "#@/components/comment/editor/CommentEditor";
import { useComments } from "#@/components/comment/hooks/useComments";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { createErrorNotification, Link } from "#@/util";
import styles from "./ReviewFeed.module.css";
import { getFeedLocale, getRelativeReviewTime } from "./feedModel";
import type { UserComment } from "#@/components/comment/types";

export interface ReviewFeedCommentsProps {
  reviewId: string;
}

function FeedCommentRow({ comment }: { comment: UserComment }) {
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

export function ReviewFeedComments({ reviewId }: ReviewFeedCommentsProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const queryClient = useQueryClient();
  const editorRef = useRef<Editor | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [hasContent, setHasContent] = useState(false);

  const commentsQuery = useComments({
    sourceId: reviewId,
    sourceType: FindAllCommentsDto.sourceType.REVIEW,
    offset: 0,
    limit: showAll ? 100 : 3,
  });

  const comments = useMemo(() => {
    const data = (commentsQuery.data?.data ?? []) as UserComment[];
    return data.toSorted((a, b) => {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [commentsQuery.data]);

  const totalComments = commentsQuery.data?.pagination.totalItems ?? 0;
  const hasMore = totalComments > 3;

  const createComment = useMutation({
    mutationFn: async (content: string) => {
      await CommentService.commentControllerCreateV1({
        sourceId: reviewId,
        sourceType: CreateCommentDto.sourceType.REVIEW,
        content,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["comments", FindAllCommentsDto.sourceType.REVIEW, reviewId],
      });
      void queryClient.invalidateQueries({
        queryKey: [
          "statistics",
          FindAllCommentsDto.sourceType.REVIEW,
          reviewId,
        ],
      });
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
    if (!editor || editor.isDestroyed || editor.isEmpty) return;
    createComment.mutate(editor.getHTML());
  };

  return (
    <section
      className={styles.commentsPanel}
      aria-label={t("reviews.feed.comments.title")}
      data-slot={"review-feed-comments"}
    >
      <div className={styles.commentsList}>
        {commentsQuery.isLoading &&
          Array.from({ length: 2 }, (_, index) => (
            <div key={index} className={styles.commentRow}>
              <Skeleton height={28} circle width={28} />
              <div className={styles.commentContent}>
                <Skeleton height={14} width={120} radius={"sm"} />
                <Skeleton height={14} width={"70%"} radius={"sm"} mt={6} />
              </div>
            </div>
          ))}
        {commentsQuery.isError && (
          <p className={styles.commentTime}>
            {t("comment.messages.fetchError")}
          </p>
        )}
        {!commentsQuery.isLoading &&
          !commentsQuery.isError &&
          comments.length === 0 && (
            <p className={styles.commentTime}>
              {t("reviews.feed.comments.empty")}
            </p>
          )}
        {comments.map((comment) => (
          <FeedCommentRow key={comment.id} comment={comment} />
        ))}
        {hasMore && !commentsQuery.isLoading && (
          <button
            type={"button"}
            className={styles.commentsToggleButton}
            onClick={() => setShowAll((previous) => !previous)}
          >
            {showAll
              ? t("reviews.feed.comments.showLess")
              : t("reviews.feed.comments.viewAll")}
          </button>
        )}
      </div>

      {userId ? (
        <div className={styles.commentEditorBox}>
          <div className={styles.commentEditorWrapper}>
            <CommentEditor
              placeholderText={t("reviews.feed.comments.placeholder")}
              onCreate={(props) => {
                // eslint-disable-next-line react/prop-types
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
      ) : (
        <button
          type={"button"}
          className={styles.commentLoginButton}
          onClick={() => void redirectToAuth()}
        >
          {t("reviews.feed.comments.loginToComment")}
        </button>
      )}
    </section>
  );
}
