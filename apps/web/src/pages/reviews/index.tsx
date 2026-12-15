import { useTranslation } from "@repo/locales";
import { ReviewFeedView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const ReviewsPage = () => {
  const { t } = useTranslation();

  return (
    <>
      <OpenGraph title={t("reviews.feed.title")} />
      <ReviewFeedView layout={"web"} />
    </>
  );
};

export default ReviewsPage;
