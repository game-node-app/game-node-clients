import type { CommentSource, UserComment } from "#@/components/comment/types";
import { sortCommentsByDate } from "#@/components/comment/util/sortCommentsByDate";
import { CommentsListItem } from "#@/components/comment/view/CommentsListItem";
import { useCommentsContext } from "#@/components/comment/view/context.ts";
import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

const REPLIES_PAGE_SIZE = 10;

interface Props extends CommentSource {
  // The source, top-level comment
  comment: UserComment;
  dataSlot?: string;
}

/**
 * A top-level comment followed by its replies, joined by a line between the
 * avatars. A single reply shows right away; more stay behind a link. <br>
 * Replies are pre-fetched with the comment, and only go one level deep:
 * replying to a reply joins the same thread and mentions its author.
 */
const CommentsThreadListView = ({
  comment,
  sourceId,
  sourceType,
  dataSlot,
}: Props) => {
  const { t } = useTranslation();
  const context = useCommentsContext();
  const [isExpanded, setIsExpanded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(REPLIES_PAGE_SIZE);

  const replies = sortCommentsByDate(comment.parentOf ?? []);
  const showReplies = isExpanded || replies.length === 1;
  const visibleReplies = showReplies ? replies.slice(0, visibleCount) : [];
  const hiddenCount = replies.length - visibleReplies.length;

  const reply = (target: UserComment) => {
    setIsExpanded(true);
    context.updateContext({
      repliedCommentId: comment.id,
      repliedCommentProfileUserId: target.profileUserId,
      replyToId: target.id !== comment.id ? target.id : undefined,
      mentionRepliedUser: target.id !== comment.id,
    });
  };

  return (
    <div className={"border-line border-b py-3"} data-slot={"comment-thread"}>
      <CommentsListItem
        comment={comment}
        sourceId={sourceId}
        sourceType={sourceType}
        onReply={() => reply(comment)}
        connected={replies.length > 0}
        dataSlot={dataSlot}
      />
      {visibleReplies.map((item, index) => (
        <CommentsListItem
          key={item.id}
          comment={item}
          sourceId={sourceId}
          sourceType={sourceType}
          onReply={() => reply(item)}
          connected={index < visibleReplies.length - 1 || hiddenCount > 0}
        />
      ))}
      {hiddenCount > 0 && (
        <UnstyledButton
          className={"text-accent ml-[46px] min-h-9 text-sm hover:underline"}
          onClick={() => {
            if (showReplies) {
              setVisibleCount((count) => count + REPLIES_PAGE_SIZE);
              return;
            }
            setIsExpanded(true);
          }}
        >
          {showReplies
            ? t("comment.actions.moreReplies")
            : t("comment.actions.showReplies", { count: hiddenCount })}
        </UnstyledButton>
      )}
    </div>
  );
};

export { CommentsThreadListView };
