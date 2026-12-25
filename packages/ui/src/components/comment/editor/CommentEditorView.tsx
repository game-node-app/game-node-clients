import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CommentEditor } from "#@/components/comment/editor/CommentEditor";
import { useComment } from "#@/components/comment/hooks/useComment";
import { invalidateCommentSourceQueries } from "#@/components/comment/util/invalidateCommentQueries";
import { useCommentsContext } from "#@/components/comment/view/context.ts";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { cn, createErrorNotification } from "#@/util";
import {
  ActionIcon,
  Button,
  LoadingOverlay,
  ScrollArea,
  UnstyledButton,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { CommentService, CreateCommentDto } from "@repo/wrapper/server";
import { IconX } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Editor } from "@tiptap/core";
import { useEffect, useRef, useState } from "react";

interface Props {
  /**
   * If available, user will be able to modify this comment. <br>
   * Ideally, should be cleared when 'onEditEnd' is called.
   */
  commentId?: string;
  /**
   * Triggered when the user clicks the cancel or finishes submitting with success.
   */
  onEditEnd?: () => void;
  sourceType: CreateCommentDto.sourceType;
  sourceId: string;
  /** Pins the composer to the bottom of its scroll container. */
  sticky?: boolean;
}

const CommentEditorView = ({
  commentId,
  sourceType,
  sourceId,
  onEditEnd,
  sticky = true,
}: Props) => {
  const { t } = useTranslation();
  const context = useCommentsContext();
  const queryClient = useQueryClient();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const editorRef = useRef<Editor>(null);
  const mentionRef = useRef<string>(null);
  const [hasContent, setHasContent] = useState(false);
  const isEditing = commentId != undefined;
  // The edit box of a comment ignores whoever the composer is replying to.
  const repliedCommentId = isEditing ? undefined : context.repliedCommentId;
  /**
   * Queries to fetch edited comment and/or replied to comment
   */
  const commentQuery = useComment(commentId, sourceType);
  const childOfProfileQuery = useUserProfile(
    isEditing ? undefined : context.repliedCommentProfileUserId,
  );
  const repliedUsername = childOfProfileQuery.data?.username;
  const mention =
    repliedCommentId && context.mentionRepliedUser && repliedUsername
      ? `@${repliedUsername}`
      : null;

  const isLoading = commentQuery.isLoading || childOfProfileQuery.isLoading;

  const previousContent = commentId ? commentQuery.data?.content : undefined;

  const clearTargetComment = () => {
    context.updateContext({
      repliedCommentId: undefined,
      repliedCommentProfileUserId: undefined,
      replyToId: undefined,
      mentionRepliedUser: false,
    });
  };

  const commentMutation = useMutation({
    mutationFn: async (content: string) => {
      if (commentId) {
        await CommentService.commentControllerUpdateV1(commentId, {
          sourceType,
          content: content,
        });
        return;
      }

      await CommentService.commentControllerCreateV1({
        sourceId,
        sourceType,
        content: content,
        childOf: repliedCommentId,
        replyToId: context.replyToId,
      });
    },
    onSettled: () => {
      invalidateCommentSourceQueries(queryClient, sourceType, sourceId);
    },
    onSuccess: () => {
      if (commentId) {
        void queryClient.invalidateQueries({
          queryKey: ["comment", "findOne", sourceType, commentId],
        });
      } else {
        editorRef.current?.commands.clearContent();
        setHasContent(false);
        clearTargetComment();
      }
      notifications.show({
        color: "green",
        message: t("comment.messages.submitted"),
      });
      onEditEnd?.();
    },
    onError: createErrorNotification,
  });

  /**
   * Essentially focuses the editor when the reply button is pressed
   */
  useEffect(() => {
    if (repliedCommentId != undefined) {
      editorRef.current?.commands.focus("end");
    }
  }, [repliedCommentId]);

  // Starts a reply to a reply with "@author ", without touching typed text.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || editor.isDestroyed) return;
    const previous = mentionRef.current;
    if (previous && editor.getText().trim() === previous) {
      editor.commands.clearContent(true);
    }
    mentionRef.current = null;
    if (mention && editor.isEmpty) {
      editor
        .chain()
        .insertContent({ type: "text", text: `${mention} ` })
        .focus("end")
        .run();
      mentionRef.current = mention;
    }
  }, [mention]);

  const submitComment = () => {
    const editor = editorRef.current;
    if (editor && !editor.isDestroyed && !editor.isEmpty) {
      commentMutation.mutate(editor.getHTML());
    }
  };

  const rootClassName = cn(
    "relative flex w-full flex-col gap-2",
    sticky && !isEditing && "border-line sticky bottom-0 mt-auto border-t py-3",
  );
  const rootStyle =
    sticky && !isEditing
      ? { background: "var(--mantine-color-body)" }
      : undefined;

  if (!userId) {
    return (
      <div className={rootClassName} style={rootStyle}>
        <UnstyledButton
          onClick={() => void redirectToAuth()}
          className={"bg-paper-2 text-muted rounded-full px-4 py-2.5 text-sm"}
          data-slot={"review-comment-login"}
        >
          {t("reviews.feed.comments.loginToComment")}
        </UnstyledButton>
      </div>
    );
  }

  const editorBox = (
    <div className={"bg-paper-2 min-w-0 flex-1 rounded-2xl px-4 py-2 text-sm"}>
      <ScrollArea.Autosize mah={100}>
        <CommentEditor
          className={
            "border-0 bg-transparent [&_.ProseMirror_p]:m-0 [&_.mantine-RichTextEditor-content]:bg-transparent [&_.tiptap]:p-0"
          }
          placeholderText={t("comment.placeholders.reply")}
          content={previousContent}
          onCreate={({ editor }) => {
            editorRef.current = editor;
            setHasContent(!editor.isEmpty);
          }}
          onUpdate={({ editor }) => {
            setHasContent(!editor.isEmpty);
          }}
        />
      </ScrollArea.Autosize>
    </div>
  );

  const submitButton = (
    <Button
      radius={"xl"}
      onClick={submitComment}
      disabled={!hasContent}
      loading={commentMutation.isPending}
    >
      {isEditing ? t("actions.save") : t("comment.actions.reply")}
    </Button>
  );

  return (
    <div
      className={rootClassName}
      style={rootStyle}
      data-slot={"comment-composer"}
    >
      <LoadingOverlay visible={isLoading} />
      {repliedCommentId && repliedUsername && (
        <div className={"flex items-center justify-between pl-[46px]"}>
          <span className={"text-muted text-[13px]"}>
            {t("comment.labels.replyingTo", { username: repliedUsername })}
          </span>
          <ActionIcon
            variant={"subtle"}
            color={"gray"}
            size={"sm"}
            aria-label={t("actions.cancel")}
            onClick={clearTargetComment}
          >
            <IconX size={14} />
          </ActionIcon>
        </div>
      )}
      {isEditing ? (
        <>
          {editorBox}
          <div className={"flex justify-end gap-2"}>
            <Button
              variant={"subtle"}
              color={"gray"}
              radius={"xl"}
              onClick={onEditEnd}
            >
              {t("actions.cancel")}
            </Button>
            {submitButton}
          </div>
        </>
      ) : (
        <div className={"flex w-full items-center gap-2.5"}>
          <UserAvatar userId={userId} size={36} radius={"xl"} />
          {editorBox}
          {submitButton}
        </div>
      )}
    </div>
  );
};

export { CommentEditorView };
