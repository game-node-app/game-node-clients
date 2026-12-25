import { useState } from "react";
import { Button, UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureCommentResponseDto,
} from "@repo/wrapper/server";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { CommentMoreIcon } from "#@/components/comment/icons/comment-more";
import { CommentPost } from "#@/components/comment/view/CommentPost";
import { CommentsSkeleton } from "#@/components/comment/view/CommentsSkeleton";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { ItemDropdown } from "#@/components/general/input/ItemDropdown/ItemDropdown";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import {
  useAddCaptureCommentMutation,
  useCaptureComments,
  useDeleteCaptureCommentMutation,
} from "../hooks";

const LINK_CLASS =
  "text-muted hover:text-foreground focus-visible:ring-focus min-h-11 self-start rounded-sm text-sm font-semibold focus-visible:outline-none focus-visible:ring-2";

interface RowProps {
  comment: CaptureCommentResponseDto;
  viewerId?: string | null;
  onDelete: () => void;
  onReport: () => void;
}

function CaptureFeedCommentRow({
  comment,
  viewerId,
  onDelete,
  onReport,
}: RowProps) {
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_COMMENT,
    sourceId: comment.id,
    content: comment.content,
    authorId: comment.profileUserId,
  });

  return (
    <div className={"border-line border-b py-3"} data-slot={"comment-thread"}>
      <CommentPost
        userId={comment.author?.userId ?? comment.profileUserId}
        createdAt={comment.createdAt}
        menu={
          <ItemDropdown size={"sm"} icon={<CommentMoreIcon size={18} />}>
            {comment.profileUserId === viewerId ? (
              <ItemDropdown.RemoveButton onClick={onDelete} />
            ) : (
              <ItemDropdown.ReportButton onClick={onReport} />
            )}
          </ItemDropdown>
        }
      >
        <ContentTranslationSwap translation={translation}>
          <p className={"text-foreground m-0 whitespace-pre-wrap break-words text-sm"}>
            {translation.content}
          </p>
        </ContentTranslationSwap>
        <ContentTranslationToggle translation={translation} />
      </CommentPost>
    </div>
  );
}

function CaptureFeedCommentComposer({
  captureId,
  viewerId,
}: {
  captureId: string;
  viewerId?: string | null;
}) {
  const { t } = useTranslation();
  const redirectToAuth = useRedirectToAuth();
  const mutation = useAddCaptureCommentMutation();
  const [content, setContent] = useState("");

  if (!viewerId) {
    return (
      <UnstyledButton
        onClick={() => void redirectToAuth()}
        className={"bg-paper-2 text-muted rounded-full px-4 py-2.5 text-sm"}
      >
        {t("reviews.feed.comments.loginToComment")}
      </UnstyledButton>
    );
  }

  const submit = () => {
    const trimmed = content.trim();
    if (!trimmed || mutation.isPending) return;
    mutation.mutate(
      { captureId, content: trimmed },
      { onSuccess: () => setContent("") },
    );
  };

  return (
    <div
      className={"flex w-full items-center gap-2.5 pt-1"}
      data-slot={"comment-composer"}
    >
      <UserAvatar userId={viewerId} size={36} radius={"xl"} />
      <input
        value={content}
        onChange={(event) => setContent(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submit();
          }
        }}
        placeholder={t("comment.placeholders.reply")}
        aria-label={t("comment.placeholders.reply")}
        disabled={mutation.isPending}
        enterKeyHint={"send"}
        className={
          "bg-paper-2 text-foreground placeholder:text-muted focus-visible:ring-focus min-w-0 flex-1 rounded-2xl border-0 px-4 py-2 text-sm outline-none focus-visible:ring-2"
        }
      />
      <Button
        radius={"xl"}
        onClick={submit}
        disabled={!content.trim()}
        loading={mutation.isPending}
      >
        {t("comment.actions.reply")}
      </Button>
    </div>
  );
}

/** Comments expanded under a feed capture, styled like the post comments. */
export function CaptureFeedComments({
  captureId,
  commentsCount,
  viewerId,
  onReportComment,
}: {
  captureId: string;
  /** Sizes the loading placeholder. */
  commentsCount: number;
  viewerId?: string | null;
  onReportComment: (commentId: string) => void;
}) {
  const { t } = useTranslation();
  const query = useCaptureComments(captureId);
  const deleteMutation = useDeleteCaptureCommentMutation();
  const comments = query.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div
      className={"border-line mt-1 flex flex-col gap-2 border-t pt-1"}
      data-slot={"capture-feed-comments"}
    >
      {query.isLoading && <CommentsSkeleton count={commentsCount} />}
      {comments.length > 0 && (
        <div>
          {comments.map((comment) => (
            <CaptureFeedCommentRow
              key={comment.id}
              comment={comment}
              viewerId={viewerId}
              onDelete={() =>
                deleteMutation.mutate({ captureId, commentId: comment.id })
              }
              onReport={() => onReportComment(comment.id)}
            />
          ))}
        </div>
      )}
      {!query.isLoading && !query.isError && comments.length === 0 && (
        <p className={"text-muted m-0 py-3 text-center text-sm"}>
          {t("captures.viewer.noComments")}
        </p>
      )}
      {query.isError && (
        <div className={"flex items-center gap-2"} role={"alert"}>
          <span className={"text-muted text-sm"}>
            {t("comment.messages.fetchError")}
          </span>
          <UnstyledButton
            className={LINK_CLASS}
            onClick={() => void query.refetch()}
          >
            {t("actions.retry")}
          </UnstyledButton>
        </div>
      )}
      {query.hasNextPage && (
        <UnstyledButton
          className={LINK_CLASS}
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {t("actions.seeMore")}
        </UnstyledButton>
      )}
      <CaptureFeedCommentComposer
        key={captureId}
        captureId={captureId}
        viewerId={viewerId}
      />
    </div>
  );
}
