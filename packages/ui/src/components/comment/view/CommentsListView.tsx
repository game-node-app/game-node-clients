import {
  useComments,
  UseCommentsProps,
} from "#@/components/comment/hooks/useComments";
import { sortCommentsByDate } from "#@/components/comment/util/sortCommentsByDate";
import { CommentsThreadListView } from "#@/components/comment/view/CommentsThreadListView";
import { GameViewPagination } from "#@/components/game/view/GameViewPagination";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { LoadingOverlay, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

type Props = Omit<UseCommentsProps, "limit" | "offset"> & {
  /** Shown when there are no comments. */
  emptyMessage?: string;
};

const COMMENTS_LIST_VIEW_DEFAULT_LIMIT = 10;

const CommentsListView = ({ emptyMessage, ...hookProps }: Props) => {
  const { t } = useTranslation();
  const [offset, setOffset] = useState(0);
  const offsetAsPage =
    offset >= COMMENTS_LIST_VIEW_DEFAULT_LIMIT
      ? Math.ceil((offset + 1) / COMMENTS_LIST_VIEW_DEFAULT_LIMIT)
      : 1;
  const commentsQuery = useComments({
    ...hookProps,
    offset,
    limit: COMMENTS_LIST_VIEW_DEFAULT_LIMIT,
  });

  const comments = sortCommentsByDate(commentsQuery.data?.data ?? []);

  const hasNextPage =
    commentsQuery.data != undefined &&
    commentsQuery.data.pagination.hasNextPage;

  const shouldShowPagination =
    commentsQuery.data != undefined && (offsetAsPage !== 1 || hasNextPage);
  return (
    <Stack className={"relative h-full w-full gap-0"}>
      {commentsQuery.isError && (
        <CenteredErrorMessage message={t("comment.messages.fetchError")} />
      )}
      <LoadingOverlay visible={commentsQuery.isLoading} />
      {comments.length > 0 && (
        <div className={"border-line border-t"}>
          {comments.map((comment) => (
            <CommentsThreadListView
              key={comment.id}
              comment={comment}
              sourceId={hookProps.sourceId}
              sourceType={hookProps.sourceType}
            />
          ))}
        </div>
      )}
      {emptyMessage && commentsQuery.data?.data.length === 0 && offset === 0 && (
        <Text className={"text-muted py-6 text-center text-sm"}>
          {emptyMessage}
        </Text>
      )}
      {shouldShowPagination && (
        <GameViewPagination
          page={offsetAsPage}
          paginationInfo={commentsQuery.data?.pagination}
          onPaginationChange={(page) => {
            const pageAsOffset = COMMENTS_LIST_VIEW_DEFAULT_LIMIT * (page - 1);
            setOffset(pageAsOffset);
          }}
        />
      )}
    </Stack>
  );
};

export { CommentsListView };