import { CommentsLikeButton } from "#@/components/comment/input/CommentsLikeButton";
import { CommentsReplyButton } from "#@/components/comment/input/CommentsReplyButton";
import type { CommentSource, UserComment } from "#@/components/comment/types";
import { getCommentStatisticsType } from "#@/components/comment/util/getCommentStatisticsType.ts";

interface Props extends Pick<CommentSource, "sourceType"> {
  comment: UserComment;
  onReply: () => void;
}

const CommentsListItemActions = ({ comment, sourceType, onReply }: Props) => (
  <div className={"-ml-1.5 flex items-center gap-1"}>
    <CommentsReplyButton
      count={comment.parentOf?.length}
      onClick={onReply}
    />
    <CommentsLikeButton
      sourceId={comment.id}
      sourceType={getCommentStatisticsType(sourceType)}
    />
  </div>
);

export { CommentsListItemActions };
