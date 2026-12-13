import { useMemo, useState } from "react";
import { ActionIcon, Button, Text, TextInput } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureCommentResponseDto,
} from "@repo/wrapper/server";
import {
  IconFlag,
  IconMessageCircle,
  IconSend,
  IconTrash,
} from "@tabler/icons-react";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn } from "#@/util";
import {
  useAddCaptureCommentMutation,
  useCaptureComments,
  useDeleteCaptureCommentMutation,
} from "../hooks";
import { getCaptureImageUrl } from "../util/captureConstants";
import { formatViewerRelativeTime } from "./captureViewerUtils";

export interface CaptureCommentsSectionProps {
  captureId: string;
  /** Shape count available before the first page loads. */
  commentsCount: number;
  viewerId?: string | null;
  /** Opens the report form for a comment written by someone else. */
  onReportComment?: (commentId: string) => void;
  className?: string;
  /** Height cap of the scrollable comment list. */
  listClassName?: string;
  dense?: boolean;
}

/**
 * One-line preview shown by the collapsed mobile sheet. It reuses the same
 * comments query key as the full thread, so opening the sheet does not repeat
 * the request.
 */
export function CaptureCommentsPreview({
  captureId,
  commentsCount,
  onExpand,
}: {
  captureId: string;
  commentsCount: number;
  onExpand: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const commentsQuery = useCaptureComments(captureId);
  const preview = commentsQuery.data?.pages[0]?.data[0];
  const total = commentsQuery.data?.pages[0]?.total ?? commentsCount;
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_COMMENT,
    sourceId: preview?.id,
    content: preview?.content,
    authorId: preview?.profileUserId,
  });

  if (!preview) {
    return (
      <button
        type={"button"}
        onClick={onExpand}
        className={
          "focus-visible:ring-focus mt-2 flex w-full items-center justify-center gap-1 rounded-md border border-line bg-paper-2 p-2 text-xs font-medium text-brand-4 transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2"
        }
      >
        {t("captures.viewer.commentsTitle", { count: total })}
      </button>
    );
  }

  // The row is a button (it opens the thread), so the translation switch sits
  // right below it instead of nested inside, where its click would expand the
  // sheet as well.
  return (
    <div>
      <button
        type={"button"}
        onClick={onExpand}
        className={
          "focus-visible:ring-focus mt-2 flex w-full items-start gap-2 rounded-md border border-line bg-paper-2 p-2 text-left transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2"
        }
      >
        <UserAvatar
          userId={preview.author?.userId ?? preview.profileUserId}
          src={getCaptureImageUrl(preview.author?.avatarUrl)}
          size={22}
          radius={"xl"}
          className={"shrink-0"}
        >
          {preview.author?.username?.charAt(0).toUpperCase()}
        </UserAvatar>
        <span className={"min-w-0 flex-1"}>
          <span className={"flex items-baseline justify-between gap-2"}>
            <span className={"truncate text-xs font-semibold text-foreground"}>
              {preview.author?.username}
            </span>
            <span className={"shrink-0 text-[10px] text-dimmed"}>
              {formatViewerRelativeTime(preview.createdAt, language)}
            </span>
          </span>
          <ContentTranslationSwap
            translation={translation}
            inline
            className={"mt-0.5 line-clamp-1 text-xs text-muted"}
          >
            {translation.content}
          </ContentTranslationSwap>
        </span>
        <span className={"shrink-0 text-[10px] text-brand-4"}>
          {t("captures.viewer.commentsTitle", { count: total })}
        </span>
      </button>
      <ContentTranslationToggle
        translation={translation}
        className={"mt-0.5 pl-10"}
      />
    </div>
  );
}

interface CaptureCommentRowProps {
  comment: CaptureCommentResponseDto;
  viewerId?: string | null;
  dense: boolean;
  deleting: boolean;
  onDelete: () => void;
  onReport?: () => void;
}

/**
 * One comment of the thread. Owns the translation of its own text, since the
 * list renders a variable number of rows (hooks cannot live inside `map`).
 */
function CaptureCommentRow({
  comment,
  viewerId,
  dense,
  deleting,
  onDelete,
  onReport,
}: CaptureCommentRowProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const commentAuthor = comment.author;
  const isOwnComment = comment.profileUserId === viewerId;
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_COMMENT,
    sourceId: comment.id,
    content: comment.content,
    authorId: comment.profileUserId,
  });

  return (
    <div className={"flex items-start gap-2"}>
      <UserAvatar
        userId={commentAuthor?.userId ?? comment.profileUserId}
        src={getCaptureImageUrl(commentAuthor?.avatarUrl)}
        size={dense ? 22 : 26}
        radius={"xl"}
        className={"shrink-0"}
      >
        {commentAuthor?.username?.charAt(0).toUpperCase()}
      </UserAvatar>
      <div className={"min-w-0 flex-1"}>
        <div
          className={"flex items-baseline justify-between gap-2 leading-tight"}
        >
          <Text size="xs" fw={600} className={"truncate"}>
            {commentAuthor?.username}
          </Text>
          <Text size="xs" c="dimmed" className={"shrink-0"}>
            {formatViewerRelativeTime(comment.createdAt, language)}
          </Text>
        </div>
        <ContentTranslationSwap translation={translation}>
          <Text size="sm" className={"mt-0.5 whitespace-pre-wrap break-words"}>
            {translation.content}
          </Text>
        </ContentTranslationSwap>
        <ContentTranslationToggle
          translation={translation}
          className={"mt-0.5"}
        />
      </div>
      {viewerId && !isOwnComment && onReport && (
        <ActionIcon
          variant={"subtle"}
          color={"gray"}
          size={"sm"}
          aria-label={t("captures.viewer.report")}
          onClick={onReport}
        >
          <IconFlag size={13} aria-hidden />
        </ActionIcon>
      )}
      {isOwnComment && (
        <ActionIcon
          variant={"subtle"}
          color={"gray"}
          size={"sm"}
          aria-label={t("captures.common.delete")}
          loading={deleting}
          onClick={onDelete}
        >
          <IconTrash size={13} aria-hidden />
        </ActionIcon>
      )}
    </div>
  );
}

/**
 * Comment thread and composer of the viewer. The same section is used by the
 * desktop detail panel and by the expanded mobile sheet, so creation and
 * deletion go through the shared capture mutations exactly once.
 */
export function CaptureCommentsSection({
  captureId,
  commentsCount,
  viewerId,
  onReportComment,
  className,
  listClassName,
  dense = false,
}: CaptureCommentsSectionProps) {
  const { t } = useTranslation();
  const commentsQuery = useCaptureComments(captureId);
  const addCommentMutation = useAddCaptureCommentMutation();
  const deleteCommentMutation = useDeleteCaptureCommentMutation();
  const [content, setContent] = useState("");

  const comments = useMemo(
    () => commentsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [commentsQuery.data],
  );
  const total = commentsQuery.data?.pages[0]?.total ?? commentsCount;
  const canComment = Boolean(viewerId);

  const submit = () => {
    const trimmed = content.trim();

    if (!trimmed || !canComment || addCommentMutation.isPending) return;

    addCommentMutation.mutate(
      { captureId, content: trimmed },
      { onSuccess: () => setContent("") },
    );
  };

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className={cn("flex items-center gap-1.5", dense && "mb-1")}>
        <IconMessageCircle size={dense ? 14 : 16} aria-hidden />
        <Text size={dense ? "xs" : "sm"} fw={600}>
          {t("captures.viewer.commentsTitle", { count: total })}
        </Text>
      </div>

      <div
        className={cn(
          "mt-2 min-h-0 space-y-3 overflow-y-auto pr-1",
          listClassName,
        )}
      >
        {comments.length === 0 ? (
          <Text size="xs" c="dimmed">
            {t("captures.viewer.noComments")}
          </Text>
        ) : (
          comments.map((comment) => (
            <CaptureCommentRow
              key={comment.id}
              comment={comment}
              viewerId={viewerId}
              dense={dense}
              deleting={deleteCommentMutation.isPending}
              onDelete={() =>
                deleteCommentMutation.mutate({
                  captureId,
                  commentId: comment.id,
                })
              }
              onReport={
                onReportComment ? () => onReportComment(comment.id) : undefined
              }
            />
          ))
        )}

        {commentsQuery.hasNextPage && (
          <Button
            variant={"subtle"}
            size={"compact-xs"}
            loading={commentsQuery.isFetchingNextPage}
            onClick={() => void commentsQuery.fetchNextPage()}
          >
            {t("actions.showMore")}
          </Button>
        )}
      </div>

      <TextInput
        mt={"sm"}
        size={dense ? "xs" : "sm"}
        value={content}
        onChange={(event) => setContent(event.currentTarget.value)}
        placeholder={t("captures.viewer.commentPlaceholder")}
        aria-label={t("captures.viewer.commentPlaceholder")}
        disabled={!canComment || addCommentMutation.isPending}
        rightSectionPointerEvents={"all"}
        rightSection={
          <ActionIcon
            variant={"subtle"}
            color={"brand"}
            size={"sm"}
            aria-label={t("actions.submit")}
            disabled={!content.trim() || !canComment}
            loading={addCommentMutation.isPending}
            onClick={submit}
          >
            <IconSend size={14} aria-hidden />
          </ActionIcon>
        }
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
      />
    </div>
  );
}
