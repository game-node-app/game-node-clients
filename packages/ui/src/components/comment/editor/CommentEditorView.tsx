import { useUserProfile } from "#@/components";
import { CommentEditor } from "#@/components/comment/editor/CommentEditor";
import { useComment } from "#@/components/comment/hooks/useComment";
import { useCommentsContext } from "#@/components/comment/view/context.ts";
import { createErrorNotification } from "#@/util";
import {
  ActionIcon,
  Box,
  Group,
  LoadingOverlay,
  ScrollArea,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { CommentService, CreateCommentDto } from "@repo/wrapper/server";
import { IconArrowRight, IconBrandTelegram } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Editor } from "@tiptap/core";
import { useEffect, useRef } from "react";
import classes from "./CommentEditorView.module.css";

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
  /**
   * `compact` renders the single-line field with the square brand send button
   * used by the game discussion side panel; `default` keeps the full editor.
   */
  variant?: "default" | "compact";
}

const CommentEditorView = ({
  commentId,
  sourceType,
  sourceId,
  onEditEnd,
  variant = "default",
}: Props) => {
  const { t } = useTranslation();
  const context = useCommentsContext();
  const queryClient = useQueryClient();
  const editorRef = useRef<Editor>(null);
  /**
   * Queries to fetch edited comment and/or replied to comment
   */
  const commentQuery = useComment(commentId, sourceType);
  const childOfProfileQuery = useUserProfile(
    context.repliedCommentProfileUserId,
  );

  const isLoading = commentQuery.isLoading || childOfProfileQuery.isLoading;

  const previousContent = commentId ? commentQuery.data?.content : undefined;

  const clearTargetComment = () => {
    context.updateContext({
      repliedCommentId: undefined,
      repliedCommentProfileUserId: undefined,
    });
  };

  const clearEditor = () => {
    editorRef.current?.commands.clearContent();
    clearTargetComment();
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
        childOf: context.repliedCommentId,
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["comments", sourceType, sourceId],
      });
      // the comment count on the source's card comes from its statistics
      void queryClient.invalidateQueries({
        queryKey: ["statistics", sourceType, sourceId],
      });
    },
    onSuccess: () => {
      if (commentId) {
        void queryClient.invalidateQueries({
          queryKey: ["comment", "findOne", sourceType, commentId],
        });
      }
      notifications.show({
        color: "green",
        message: t("comment.messages.submitted"),
      });
      clearEditor();
      if (onEditEnd) onEditEnd();
    },
    onError: (err) => {
      if (onEditEnd) onEditEnd();
      createErrorNotification(err);
    },
  });

  /**
   * Essentially focuses the editor when the reply button is pressed
   */
  useEffect(() => {
    if (context.repliedCommentId != undefined) {
      editorRef.current?.commands.focus();
    }
  }, [context.repliedCommentId]);

  const submitComment = () => {
    const editor = editorRef.current;
    if (editor && !editor.isDestroyed && !editor.isEmpty) {
      commentMutation.mutate(editor.getHTML());
    }
  };

  const editorNode = (variant: "default" | "compact") => (
    <CommentEditor
      className={variant === "compact" ? classes.compactEditor : undefined}
      content={previousContent}
      onCreate={(props) => {
        // eslint-disable-next-line react/prop-types
        editorRef.current = props.editor;
      }}
    />
  );

  const replyingTo = childOfProfileQuery.data != undefined && (
    <UnstyledButton onClick={clearTargetComment}>
      <Text className={"text-sm text-dimmed text-start underline"}>
        {t("comment.labels.replyingTo", {
          username: childOfProfileQuery.data.username,
        })}
      </Text>
    </UnstyledButton>
  );

  if (variant === "compact") {
    return (
      <Stack className={"w-full gap-1.5"}>
        <LoadingOverlay visible={isLoading} />
        {replyingTo}
        <Group className={"w-full flex-nowrap items-center"} gap={8}>
          <div className={classes.compactField}>
            <ScrollArea.Autosize mah={80} type={"never"}>
              {editorNode("compact")}
            </ScrollArea.Autosize>
          </div>
          <ActionIcon
            size={40}
            radius={"md"}
            color={"brand"}
            variant={"filled"}
            aria-label={t("actions.submit")}
            onClick={submitComment}
            loading={commentMutation.isPending}
          >
            <IconBrandTelegram size={18} />
          </ActionIcon>
        </Group>
      </Stack>
    );
  }

  return (
    <Stack className={"w-full sticky py-1 bottom-0 left-0 gap-1.5 mt-auto"}>
      <LoadingOverlay visible={isLoading} />
      {replyingTo}

      <Group className={"w-full flex-nowrap items-center"}>
        <Box className={"w-10/12 lg:flex-grow"}>
          <ScrollArea.Autosize mah={100}>
            {editorNode("default")}
          </ScrollArea.Autosize>
        </Box>

        <ActionIcon
          size={"xl"}
          aria-label={t("actions.submit")}
          onClick={submitComment}
          loading={commentMutation.isPending}
        >
          <IconArrowRight />
        </ActionIcon>
      </Group>
    </Stack>
  );
};

export { CommentEditorView };
