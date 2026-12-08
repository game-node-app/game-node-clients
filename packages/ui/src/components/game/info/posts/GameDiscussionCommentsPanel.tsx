import {
  CenteredErrorMessage,
  CenteredLoading,
  CommentsView,
} from "#@/components";
import { CommentEditorView } from "#@/components/comment/editor/CommentEditorView";
import { useComments } from "#@/components/comment/hooks/useComments";
import { GameDiscussionCommentCard } from "#@/components/game/info/posts/GameDiscussionCommentCard";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { FindAllCommentsDto } from "@repo/wrapper/server";

interface Props {
  selectedPostId?: string;
}

/**
 * "Comentários nesta postagem" panel of the desktop discussion tab. Shows the
 * comments of the selected post (the first one by default) and keeps the
 * existing create/like/delete/report behaviours of the comments feature.
 */
const GameDiscussionCommentsPanel = ({ selectedPostId }: Props) => {
  const { t } = useTranslation();
  const commentsQuery = useComments({
    sourceId: selectedPostId ?? "",
    sourceType: FindAllCommentsDto.sourceType.POST,
    limit: 20,
    orderBy: { createdAt: "ASC" },
    enabled: selectedPostId != undefined,
  });

  const comments = commentsQuery.data?.data ?? [];

  return (
    <GamePanel
      title={
        <span className="text-[15px]">
          {t("comment.titles.commentsInPost")}
        </span>
      }
      className="gap-3 p-4 lg:gap-3 lg:p-5"
    >
      {selectedPostId == undefined ? (
        <Text fz={12} className={"text-dimmed-1"}>
          {t("game.page.discussion.selectPost")}
        </Text>
      ) : (
        <CommentsView>
          {commentsQuery.isError ? (
            <CenteredErrorMessage message={t("comment.messages.fetchError")} />
          ) : commentsQuery.isLoading ? (
            <CenteredLoading />
          ) : comments.length === 0 ? (
            <Text fz={12} className={"text-dimmed-1"}>
              {t("game.page.discussion.commentsEmpty")}
            </Text>
          ) : (
            <div
              className="flex w-full flex-col gap-3"
              data-testid="discussion-comments-list"
            >
              {comments.map((comment) => (
                <GameDiscussionCommentCard
                  key={comment.id}
                  comment={comment}
                  sourceId={selectedPostId}
                  sourceType={FindAllCommentsDto.sourceType.POST}
                />
              ))}
            </div>
          )}
          <CommentEditorView
            sourceId={selectedPostId}
            sourceType={FindAllCommentsDto.sourceType.POST}
            variant={"compact"}
          />
        </CommentsView>
      )}
    </GamePanel>
  );
};

export { GameDiscussionCommentsPanel };
