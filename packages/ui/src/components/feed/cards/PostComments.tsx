import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { CreateCommentDto } from "@repo/wrapper/server";
import { CommentEditorView } from "#@/components/comment/editor/CommentEditorView";
import { useInfiniteComments } from "#@/components/comment/hooks/useInfiniteComments";
import { CommentsSkeleton } from "#@/components/comment/view/CommentsSkeleton";
import { CommentsThreadListView } from "#@/components/comment/view/CommentsThreadListView";
import { CommentsView } from "#@/components/comment/view/CommentsView";

export const POST_COMMENTS_PAGE_SIZE = 3;

const LINK_CLASS =
  "text-muted hover:text-foreground focus-visible:ring-focus min-h-11 self-start rounded-sm text-sm font-semibold focus-visible:outline-none focus-visible:ring-2";

/**
 * Comments expanded under a feed post: the first few threads, "see more" for
 * the next ones and the reply composer.
 */
export function PostComments({
  postId,
  commentsCount,
  sourceType = "post",
}: {
  /** Id of the commented item. */
  postId: string;
  /** Activities share the same inline thread. */
  sourceType?: "post" | "activity";
  /** Sizes the loading placeholder. */
  commentsCount: number;
}) {
  const { t } = useTranslation();
  const query = useInfiniteComments({
    sourceId: postId,
    sourceType,
    limit: POST_COMMENTS_PAGE_SIZE,
  });
  const { comments, isLoading, isError, hasNextPage, isFetchingNextPage } =
    query;
  const failed = isError && !isFetchingNextPage;

  return (
    <CommentsView>
      <div
        className={"border-line flex flex-col gap-2 border-t pt-1"}
        data-slot={"post-comments"}
      >
        {isLoading && <CommentsSkeleton count={commentsCount} />}
        {comments.length > 0 && (
          <div>
            {comments.map((comment) => (
              <CommentsThreadListView
                key={comment.id}
                comment={comment}
                sourceId={postId}
                sourceType={sourceType as CreateCommentDto.sourceType}
              />
            ))}
          </div>
        )}
        {!isLoading && !isError && comments.length === 0 && (
          <p className={"text-muted m-0 py-3 text-center text-sm"}>
            {t("captures.viewer.noComments")}
          </p>
        )}
        {failed && (
          <div className={"flex items-center gap-2"} role={"alert"}>
            <span className={"text-muted text-sm"}>
              {t("comment.messages.fetchError")}
            </span>
            <UnstyledButton
              className={LINK_CLASS}
              onClick={() =>
                void (query.isFetchNextPageError
                  ? query.fetchNextPage()
                  : query.refetch())
              }
            >
              {t("actions.retry")}
            </UnstyledButton>
          </div>
        )}
        {hasNextPage && !failed && (
          <UnstyledButton
            className={LINK_CLASS}
            disabled={isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {t("actions.seeMore")}
          </UnstyledButton>
        )}
        <CommentEditorView
          sourceId={postId}
          sourceType={sourceType as CreateCommentDto.sourceType}
          sticky={false}
        />
      </div>
    </CommentsView>
  );
}
