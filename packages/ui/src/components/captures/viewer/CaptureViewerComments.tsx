import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { useMergedRef } from "@mantine/hooks";
import { ActionIcon, Button, Text } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureCommentResponseDto,
} from "@repo/wrapper/server";
import { IconFlag, IconMessageCircle, IconTrash } from "@tabler/icons-react";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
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
import {
  onCaptureReply,
  requestCaptureReply,
  type CaptureReplyTarget,
} from "./captureReply";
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
          "focus-visible:ring-focus text-muted min-h-9 rounded-sm text-left text-sm focus-visible:outline-none focus-visible:ring-2"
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
          "focus-visible:ring-focus block w-full rounded-sm text-left focus-visible:outline-none focus-visible:ring-2"
        }
      >
        <span className={"line-clamp-2 text-sm text-foreground"}>
          <span className={"mr-1.5 font-semibold"}>
            {preview.author?.username}
          </span>
          <ContentTranslationSwap translation={translation} inline>
            {translation.content}
          </ContentTranslationSwap>
        </span>
        <span className={"mt-1 block text-xs text-muted"}>
          {t("captures.viewer.commentsTitle", { count: total })} ·{" "}
          {formatViewerRelativeTime(preview.createdAt, language)}
        </span>
      </button>
      <ContentTranslationToggle
        translation={translation}
        className={"mt-0.5"}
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
  /** `thread` is the Instagram-style desktop row: "user text" + a meta line. */
  variant?: "card" | "thread";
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
  variant = "card",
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
  const username = commentAuthor?.username;
  const replyButton = viewerId && !isOwnComment && username && (
    <button
      type={"button"}
      onClick={() =>
        requestCaptureReply(comment.captureId, {
          commentId: comment.id,
          username,
        })
      }
      data-slot={"capture-comment-reply"}
      className={
        "focus-visible:ring-focus text-muted min-h-7 rounded-sm text-xs font-semibold transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2"
      }
    >
      {t("comment.actions.reply")}
    </button>
  );

  if (variant === "thread") {
    return (
      <div className={"flex items-start gap-2.5"}>
        <UserAvatar
          userId={commentAuthor?.userId ?? comment.profileUserId}
          src={getCaptureImageUrl(commentAuthor?.avatarUrl)}
          size={32}
          radius={"xl"}
          className={"shrink-0"}
        >
          {commentAuthor?.username?.charAt(0).toUpperCase()}
        </UserAvatar>
        <div className={"min-w-0 flex-1"}>
          <div className={"rounded-lg rounded-tl-sm bg-paper-2 px-3 py-2"}>
            <div className={"flex items-baseline gap-2"}>
              <span
                className={"truncate text-sm font-semibold text-foreground"}
              >
                {commentAuthor?.username}
              </span>
              <span className={"shrink-0 text-xs text-dimmed"}>
                {formatViewerRelativeTime(comment.createdAt, language)}
              </span>
            </div>
            <ContentTranslationSwap translation={translation}>
              <Text
                size="sm"
                className={
                  "mt-0.5 whitespace-pre-wrap break-words leading-snug"
                }
              >
                {translation.content}
              </Text>
            </ContentTranslationSwap>
          </div>
          <div
            className={"mt-1 flex items-center gap-3 px-1 text-xs text-dimmed"}
          >
            {replyButton}
            {viewerId && !isOwnComment && onReport && (
              <button
                type={"button"}
                onClick={onReport}
                data-slot={"capture-comment-report"}
                className={
                  "focus-visible:ring-focus inline-flex items-center gap-1 rounded-sm font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2"
                }
              >
                <IconFlag size={12} aria-hidden />
                {t("captures.viewer.report")}
              </button>
            )}
            {isOwnComment && (
              <button
                type={"button"}
                onClick={onDelete}
                disabled={deleting}
                className={
                  "focus-visible:ring-focus inline-flex items-center gap-1 rounded-sm font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50"
                }
              >
                <IconTrash size={12} aria-hidden />
                {t("captures.common.delete")}
              </button>
            )}
            <ContentTranslationToggle translation={translation} />
          </div>
        </div>
      </div>
    );
  }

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
        {replyButton}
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
  const deleteCommentMutation = useDeleteCaptureCommentMutation();

  const comments = useMemo(
    () => commentsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [commentsQuery.data],
  );
  const total = commentsQuery.data?.pages[0]?.total ?? commentsCount;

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

      <CaptureCommentComposer
        captureId={captureId}
        viewerId={viewerId}
        className={"px-0 pb-0"}
      />
    </div>
  );
}

export interface CaptureCommentThreadProps {
  captureId: string;
  commentsCount: number;
  viewerId?: string | null;
  onReportComment?: (commentId: string) => void;
  /** Rendered above the first comment (the caption, Instagram style). */
  header?: ReactNode;
  /** Replaces the plain "no comments" line when the thread is empty. */
  emptyState?: ReactNode;
  className?: string;
}

/**
 * Instagram-style comment thread for the desktop panel: no title and no inner
 * scroll, so the caller's scroll area owns scrolling and the composer can stay
 * pinned elsewhere (`CaptureCommentComposer`).
 */
export function CaptureCommentThread({
  captureId,
  commentsCount,
  viewerId,
  onReportComment,
  header,
  emptyState,
  className,
}: CaptureCommentThreadProps) {
  const { t } = useTranslation();
  const commentsQuery = useCaptureComments(captureId);
  const deleteCommentMutation = useDeleteCaptureCommentMutation();
  const comments = useMemo(
    () => commentsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [commentsQuery.data],
  );
  const total = commentsQuery.data?.pages[0]?.total ?? commentsCount;

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {header}
      <div
        className={
          "flex items-center gap-2 border-b border-line pb-2 text-sm font-semibold text-foreground"
        }
      >
        <IconMessageCircle size={16} aria-hidden />
        {t("captures.viewer.commentsTitle", { count: total })}
      </div>
      {comments.length === 0 && !commentsQuery.isLoading
        ? (emptyState ?? (
            <div
              className={"flex flex-col items-center gap-2 py-8 text-center"}
            >
              <span
                className={
                  "grid h-11 w-11 place-items-center rounded-full bg-paper-2 text-dimmed"
                }
              >
                <IconMessageCircle size={22} aria-hidden />
              </span>
              <Text size="sm" c="dimmed" className={"max-w-[240px]"}>
                {t("captures.viewer.noComments")}
              </Text>
            </div>
          ))
        : comments.map((comment) => (
            <CaptureCommentRow
              key={comment.id}
              comment={comment}
              viewerId={viewerId}
              dense={false}
              variant={"thread"}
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
          ))}
      {commentsQuery.hasNextPage && (
        <Button
          variant={"subtle"}
          color={"gray"}
          size={"compact-sm"}
          loading={commentsQuery.isFetchingNextPage}
          onClick={() => void commentsQuery.fetchNextPage()}
        >
          {t("actions.showMore")}
        </Button>
      )}
    </div>
  );
}

/** Comment composer of the viewer, matching the post reply box. */
export function CaptureCommentComposer({
  captureId,
  viewerId,
  inputRef,
  className,
}: {
  captureId: string;
  viewerId?: string | null;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}) {
  const { t } = useTranslation();
  const addCommentMutation = useAddCaptureCommentMutation();
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState<CaptureReplyTarget | null>(null);
  const redirectToAuth = useRedirectToAuth();
  const ownRef = useRef<HTMLInputElement>(null);
  const mergedRef = useMergedRef(ownRef, inputRef);

  useEffect(
    () =>
      onCaptureReply(captureId, (target) => {
        setReplyTo(target);
        // A new reply swaps the mention and keeps what was already typed.
        setContent(
          (current) => `@${target.username} ${current.replace(/^@\S+\s*/, "")}`,
        );
        ownRef.current?.focus();
      }),
    [captureId],
  );

  const submit = () => {
    const trimmed = content.trim();

    if (!trimmed || addCommentMutation.isPending) return;

    addCommentMutation.mutate(
      {
        captureId,
        content: trimmed,
        // Removing the mention turns the reply into a plain comment.
        replyToId: trimmed.startsWith(`@${replyTo?.username} `)
          ? replyTo?.commentId
          : undefined,
      },
      {
        onSuccess: () => {
          setContent("");
          setReplyTo(null);
        },
      },
    );
  };

  if (!viewerId) {
    return (
      <div className={cn("flex flex-col px-4 py-3", className)}>
        <button
          type={"button"}
          onClick={() => void redirectToAuth()}
          className={
            "bg-paper-2 text-muted focus-visible:ring-focus rounded-full px-4 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2"
          }
        >
          {t("reviews.feed.comments.loginToComment")}
        </button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2.5 px-4 py-3", className)}>
      <UserAvatar
        userId={viewerId}
        size={36}
        radius={"xl"}
        className={"shrink-0"}
      />
      <input
        ref={mergedRef}
        value={content}
        onChange={(event) => setContent(event.currentTarget.value)}
        placeholder={t("comment.placeholders.reply")}
        aria-label={t("comment.placeholders.reply")}
        disabled={addCommentMutation.isPending}
        enterKeyHint={"send"}
        className={
          "bg-paper-2 text-foreground placeholder:text-dimmed focus-visible:ring-focus min-w-0 flex-1 rounded-2xl border-0 px-4 py-2 text-sm leading-5 outline-none focus-visible:ring-2 disabled:opacity-60"
        }
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
      />
      <Button
        radius={"xl"}
        disabled={!content.trim()}
        loading={addCommentMutation.isPending}
        onClick={submit}
      >
        {t("comment.actions.reply")}
      </Button>
    </div>
  );
}
