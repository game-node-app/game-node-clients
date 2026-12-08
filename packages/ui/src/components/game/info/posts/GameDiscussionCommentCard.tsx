import {
  ItemDropdown,
  ItemLikesButton,
  RichTextContent,
  UserAvatarGroup,
} from "#@/components";
import type { CommentSource, UserComment } from "#@/components/comment/types";
import { CommentsRemoveModal } from "#@/components/comment/view/CommentsRemoveModal";
import { CommentsReplyButton } from "#@/components/comment/input/CommentsReplyButton";
import { getCommentReportType } from "#@/components/comment/util/getCommentReportType";
import { getCommentStatisticsType } from "#@/components/comment/util/getCommentStatisticsType";
import { ReportCreateFormModal } from "#@/components/report/modal/ReportCreateFormModal";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { cn } from "#@/util";
import { useDisclosure } from "@mantine/hooks";
import { Group } from "@mantine/core";
import { IconMessages } from "@tabler/icons-react";
import dayjs from "dayjs";
import classes from "./GameDiscussion.module.css";

interface Props extends CommentSource {
  comment: UserComment;
}

/**
 * Comment card of the discussion side panel: author row with the actions menu,
 * the text and a footer with the date and the reply/like buttons. Shares the
 * remove/report modals with the default comments list.
 */
const GameDiscussionCommentCard = ({
  comment,
  sourceId,
  sourceType,
}: Props) => {
  const userId = useUserId();
  const isOwnComment = userId != undefined && comment.profileUserId === userId;
  const [removeModalOpened, removeModalUtils] = useDisclosure();
  const [reportModalOpened, reportModalUtils] = useDisclosure();

  return (
    <article className={classes.commentCard} data-testid="discussion-comment">
      <CommentsRemoveModal
        opened={removeModalOpened}
        onClose={removeModalUtils.close}
        commentId={comment.id}
        sourceId={sourceId}
        sourceType={sourceType}
      />
      <ReportCreateFormModal
        opened={reportModalOpened}
        onClose={reportModalUtils.close}
        sourceId={comment.id}
        sourceType={getCommentReportType(sourceType)}
      />
      <header className="flex w-full items-center justify-between gap-2 px-2 py-1">
        <UserAvatarGroup
          userId={comment.profileUserId}
          avatarProps={{ size: 24 }}
          groupProps={{ gap: 8, wrap: "nowrap" }}
          textProps={{
            fz: 14,
            fw: 500,
            c: "var(--gn-text-chalk)",
            lh: "normal",
          }}
        />
        <ItemDropdown size={20} iconSize={16}>
          {isOwnComment ? (
            <ItemDropdown.RemoveButton onClick={removeModalUtils.open} />
          ) : (
            <ItemDropdown.ReportButton onClick={reportModalUtils.open} />
          )}
        </ItemDropdown>
      </header>
      <div className={cn("w-full px-2", classes.cardBody, classes.postContent)}>
        <RichTextContent content={comment.content} />
      </div>
      <footer
        className={cn(
          "flex h-10 w-full items-center justify-between border-0 border-t border-solid border-line px-2 py-[10px]",
          classes.cardFooter,
        )}
      >
        <Group gap={12} wrap="nowrap">
          <span className="text-[10px] leading-normal text-chalk">
            {dayjs(comment.createdAt).format("DD/MM/YYYY")}
          </span>
          <span className="text-[10px] leading-normal text-chalk">
            {dayjs(comment.createdAt).format("HH:mm")}
          </span>
        </Group>
        <Group gap={32} wrap="nowrap">
          <CommentsReplyButton
            comment={comment}
            icon={<IconMessages size={18} stroke={1.5} />}
          />
          <ItemLikesButton
            sourceId={comment.id}
            sourceType={getCommentStatisticsType(sourceType)}
            size={"md"}
          />
        </Group>
      </footer>
    </article>
  );
};

export { GameDiscussionCommentCard };
