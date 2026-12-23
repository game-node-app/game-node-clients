import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CommentMoreIcon } from "#@/components/comment/icons/comment-more";
import type { CommentSource, UserComment } from "#@/components/comment/types";
import { getCommentReportType } from "#@/components/comment/util/getCommentReportType.ts";
import { CommentsRemoveModal } from "#@/components/comment/view/CommentsRemoveModal";
import { ItemDropdown } from "#@/components/general/input/ItemDropdown/ItemDropdown";
import { ReportCreateFormModal } from "#@/components/report/modal/ReportCreateFormModal";
import { useDisclosure } from "@mantine/hooks";

interface Props extends CommentSource {
  comment: UserComment;
  onEditStart: () => void;
}

const CommentsListItemMenu = ({
  comment,
  sourceId,
  sourceType,
  onEditStart,
}: Props) => {
  const ownUserId = useUserId();
  const [removeModalOpened, removeModalUtils] = useDisclosure();
  const [reportModalOpened, reportModalUtils] = useDisclosure();

  const isOwnComment =
    ownUserId != undefined && comment.profileUserId === ownUserId;

  return (
    <>
      {removeModalOpened && (
        <CommentsRemoveModal
          opened
          onClose={removeModalUtils.close}
          commentId={comment.id}
          sourceId={sourceId}
          sourceType={sourceType}
        />
      )}
      {reportModalOpened && (
        <ReportCreateFormModal
          opened
          onClose={reportModalUtils.close}
          sourceId={comment.id}
          sourceType={getCommentReportType(sourceType)}
        />
      )}
      <ItemDropdown size={"sm"} icon={<CommentMoreIcon size={18} />}>
        {isOwnComment ? (
          <>
            <ItemDropdown.EditButton onClick={onEditStart} />
            <ItemDropdown.RemoveButton onClick={removeModalUtils.open} />
          </>
        ) : (
          <ItemDropdown.ReportButton onClick={reportModalUtils.open} />
        )}
      </ItemDropdown>
    </>
  );
};

export { CommentsListItemMenu };
