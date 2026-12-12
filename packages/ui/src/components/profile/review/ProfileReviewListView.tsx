import { ProfileReviewListItem } from "#@/components";
import { ProfileReviewListEmpty } from "#@/components/profile/review/ProfileReviewListEmpty";
import { useUserId } from "#@/components/auth/hooks/useUserId.tsx";
import { GameView } from "#@/components/game/view/GameView.tsx";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage.tsx";
import { CenteredLoading } from "#@/components/general/CenteredLoading.tsx";
import { useReviewsForUserId } from "#@/components/review/hooks/useReviewsForUserId.ts";
import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useMemo, useState } from "react";

const DEFAULT_LIMIT = 7;

interface IUserViewListView {
  userId: string;
}

const ProfileReviewListView = ({ userId }: IUserViewListView) => {
  const { t } = useTranslation();
  const ownUserId = useUserId();

  const [page, setPage] = useState(1);

  const pageAsOffset = (page - 1) * DEFAULT_LIMIT;

  const reviewsQuery = useReviewsForUserId(userId, pageAsOffset, DEFAULT_LIMIT);

  const isEmpty =
    reviewsQuery.data == undefined || reviewsQuery.data.data.length === 0;
  const isLoading = reviewsQuery.isLoading;
  const isError = reviewsQuery.isError;

  const handlePagination = (page: number) => {
    setPage(page);
  };

  const items = useMemo(() => {
    return reviewsQuery.data?.data.map((review) => {
      return <ProfileReviewListItem key={review.id} review={review} />;
    });
  }, [reviewsQuery.data]);

  if (isLoading) {
    return <CenteredLoading />;
  } else if (isError) {
    return (
      <CenteredErrorMessage
        message={t("errors.fetchFailed", {
          resource: t("profile.tabs.reviews").toLowerCase(),
        })}
      />
    );
  } else if (isEmpty) {
    return (
      <ProfileReviewListEmpty
        isOwn={userId != undefined && userId === ownUserId}
      />
    );
  }
  return (
    <Stack w={"100%"} justify={"space-between"}>
      {/* Stretch (the default) so every list item fills the column: `start`
          sized each card to its own content, giving review cards different
          widths on mobile. */}
      <Stack w={"100%"}>{items}</Stack>
      <GameView.Pagination
        page={page}
        paginationInfo={reviewsQuery.data?.pagination}
        onPaginationChange={handlePagination}
      />
    </Stack>
  );
};

export { ProfileReviewListView };
