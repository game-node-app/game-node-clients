import { useUserId } from "#@/components/auth/hooks/useUserId";
import { ItemDropdown } from "#@/components/general/input/ItemDropdown/ItemDropdown";
import { ReportCreateFormModal } from "#@/components/report/modal/ReportCreateFormModal";
import { ReviewListItemRemoveModal } from "#@/components/review/view/ReviewListItemRemoveModal";
import { useDisclosure } from "@mantine/hooks";
import {
  CreateReportRequestDto,
  Review,
} from "../../../../../wrapper/src/server";

interface IReviewListItemDropdownProps {
  review: Pick<Review, "id" | "profileUserId">;
  onEditStart?: () => void;
  /** Smaller dots trigger for compact cards. */
  compact?: boolean;
  /** Contextual accessible name for the trigger, e.g. the review author. */
  ariaLabel?: string;
}

const ReviewListItemDropdownButton = ({
  review,
  onEditStart,
  compact,
  ariaLabel,
}: IReviewListItemDropdownProps) => {
  const ownUserId = useUserId();
  const isOwnReview =
    ownUserId != undefined && ownUserId === review.profileUserId;

  const [reviewRemoveModalOpened, reviewRemoveModalUtils] = useDisclosure();
  const [reportFormModalOpened, reportFormModalUtils] = useDisclosure();

  return (
    <>
      <ReviewListItemRemoveModal
        reviewId={review.id}
        onClose={reviewRemoveModalUtils.close}
        opened={reviewRemoveModalOpened}
      />
      <ReportCreateFormModal
        opened={reportFormModalOpened}
        onClose={reportFormModalUtils.close}
        sourceId={review.id}
        sourceType={CreateReportRequestDto.sourceType.REVIEW}
      />
      <ItemDropdown
        size={compact ? 44 : undefined}
        iconSize={compact ? 20 : undefined}
        ariaLabel={ariaLabel}
      >
        {isOwnReview ? (
          <>
            <ItemDropdown.EditButton
              onClick={() => {
                if (onEditStart) {
                  onEditStart();
                }
              }}
              disabled={!onEditStart}
            />
            <ItemDropdown.RemoveButton
              onClick={() => {
                reviewRemoveModalUtils.open();
              }}
            />
          </>
        ) : (
          <ItemDropdown.ReportButton
            onClick={() => {
              reportFormModalUtils.open();
            }}
          />
        )}
      </ItemDropdown>
    </>
  );
};

export { ReviewListItemDropdownButton };
