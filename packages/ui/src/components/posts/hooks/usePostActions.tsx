import { useUserId } from "#@/components/auth/hooks/useUserId";
import { capturesKeys } from "#@/components/captures/hooks/captureQueryKeys";
import { CommentEditorView } from "#@/components/comment/editor/CommentEditorView";
import { CommentsListView } from "#@/components/comment/view/CommentsListView";
import { CommentsView } from "#@/components/comment/view/CommentsView";
import { removePostFromFeedQueries } from "#@/components/feed/hooks/feedCache";
import { ActionConfirm } from "#@/components/general/ActionConfirm";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { ReportCreateFormModal } from "#@/components/report/modal/ReportCreateFormModal";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { createErrorNotification } from "#@/util";
import { Modal } from "#@/util/modal";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import {
  CreateReportRequestDto,
  type FeedPostDto,
  FindAllCommentsDto,
  FindTranslationsRequestDto,
  PostsService,
} from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

type PostTranslation = ReturnType<typeof useContentTranslation>;

export interface PostActionsOptions {
  /**
   * Renders the full post above the comments in the post dialog; the dialog
   * closes before opening a capture viewer.
   */
  renderFullPost?: (
    translation: PostTranslation,
    helpers: { closeComments: () => void },
  ) => ReactNode;
}

/** Translation, dialogs (comments, report, remove) and removal of a post. */
export function usePostActions(
  post: Pick<FeedPostDto, "id" | "content" | "profileUserId">,
  options: PostActionsOptions = {},
) {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [commentsOpened, comments] = useDisclosure();
  const [reportOpened, report] = useDisclosure();
  const [removeOpened, remove] = useDisclosure();
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.POST,
    sourceId: post.id,
    content: post.content,
    authorId: post.profileUserId,
  });

  const deletePostMutation = useMutation({
    mutationFn: () => PostsService.postsControllerDeleteV1(post.id),
    onError: createErrorNotification,
    onSuccess: () => {
      removePostFromFeedQueries(queryClient, post.id, userId ?? null);
      // Deleting a post releases its captures back into the feed.
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      // The captures may have gone back to private.
      queryClient.invalidateQueries({ queryKey: capturesKeys.all });
    },
  });

  const fullPost = options.renderFullPost?.(translation, {
    closeComments: comments.close,
  });

  const dialogs = (
    <>
      <ReportCreateFormModal
        opened={reportOpened}
        onClose={report.close}
        sourceId={post.id}
        sourceType={CreateReportRequestDto.sourceType.POST}
      />
      <Modal
        title={t("captures.viewer.commentsHeading")}
        opened={commentsOpened}
        onClose={comments.close}
        fullScreen={onMobile}
        size={"xl"}
        initialBreakpoint={1}
        breakpoints={[0.5, 0.75, 0.85, 1]}
        classNames={{
          body: "flex flex-col min-h-[92vh]",
        }}
      >
        {fullPost != null && (
          <div className={"pb-3"} data-slot={"post-dialog-content"}>
            {fullPost}
          </div>
        )}
        <CommentsView>
          <CommentsListView
            sourceId={post.id}
            sourceType={FindAllCommentsDto.sourceType.POST}
            emptyMessage={t("captures.viewer.noComments")}
          />
          <CommentEditorView
            sourceId={post.id}
            sourceType={FindAllCommentsDto.sourceType.POST}
          />
        </CommentsView>
      </Modal>
      <ActionConfirm
        onConfirm={() => deletePostMutation.mutate()}
        opened={removeOpened}
        onClose={remove.close}
        title={t("posts.titles.confirmRemove")}
        message={t("posts.messages.removeWarning")}
      />
    </>
  );

  return {
    translation,
    isOwnPost: userId === post.profileUserId,
    dialogs,
    openComments: comments.open,
    openReport: report.open,
    openRemove: remove.open,
  };
}
