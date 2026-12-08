import { UserComment } from "#@/components";
import { useCommentsContext } from "#@/components/comment/view/context.ts";
import { ActionIcon } from "@mantine/core";
import { IconMessageReply } from "@tabler/icons-react";
import type { ReactNode } from "react";

interface Props {
  comment: UserComment;
  /** Replaces the default reply icon. */
  icon?: ReactNode;
}

const CommentsReplyButton = ({ comment, icon }: Props) => {
  const context = useCommentsContext();

  if (comment.childOfId != undefined) {
    return null;
  }

  return (
    <ActionIcon
      variant={"subtle"}
      size={"xl"}
      color={"var(--gn-text)"}
      onClick={() => {
        context.updateContext({
          repliedCommentId: comment.id,
          repliedCommentProfileUserId: comment.profileUserId,
        });
      }}
    >
      {icon ?? <IconMessageReply />}
    </ActionIcon>
  );
};

export { CommentsReplyButton };
