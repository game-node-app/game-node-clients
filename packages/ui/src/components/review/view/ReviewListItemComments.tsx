import { CommentEditorView } from "#@/components/comment/editor/CommentEditorView";
import { ItemCommentsButton } from "#@/components/comment/input/ItemCommentsButton";
import { CommentsListView } from "#@/components/comment/view/CommentsListView";
import { CommentsView } from "#@/components/comment/view/CommentsView.tsx";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { Modal } from "#@/util";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { FindAllCommentsDto, Review } from "@repo/wrapper/server";
import type { ReactNode } from "react";
import sourceType = FindAllCommentsDto.sourceType;

interface ReviewListItemCommentsProps {
  review: Review;
  /** Optional icon for the comments button. */
  commentsIcon?: ReactNode;
}

const ReviewListItemComments = ({
  review,
  commentsIcon,
}: ReviewListItemCommentsProps) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const [commentsModalOpened, commentsModalUtils] = useDisclosure();

  return (
    <>
      <Modal
        title={t("comment.titles.commentsInReview")}
        opened={commentsModalOpened}
        onClose={commentsModalUtils.close}
        size={"xl"}
        fullScreen={onMobile}
        classNames={{
          body: "flex flex-col min-h-[92vh]",
        }}
      >
        <CommentsView>
          <CommentsListView
            enabled={commentsModalOpened}
            sourceId={review.id}
            sourceType={sourceType.REVIEW}
          />
          <CommentEditorView
            sourceType={sourceType.REVIEW}
            sourceId={review.id}
          />
        </CommentsView>
      </Modal>
      <ItemCommentsButton
        onClick={commentsModalUtils.open}
        sourceId={review.id}
        sourceType={FindAllCommentsDto.sourceType.REVIEW}
        icon={commentsIcon}
      />
    </>
  );
};

export { ReviewListItemComments };