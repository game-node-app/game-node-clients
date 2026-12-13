import { Flex, Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DetailsBox } from "../../general/DetailsBox";

/** Default carousel layout, shared so the skeleton always matches it. */
export const TRENDING_REVIEW_LAYOUT = {
  height: 440,
  slideSize: { base: "90%", sm: "40%", "2xl": "30%" },
  slideGap: { base: "xs", lg: "md" },
};

/** Stands in for `TrendingReviewCarousel` without loading its chunk. */
const TrendingReviewCarouselSkeleton = () => {
  const { t } = useTranslation();
  const { height, slideSize, slideGap } = TRENDING_REVIEW_LAYOUT;

  return (
    <DetailsBox title={t("home.trendingReviews")}>
      <Flex gap={slideGap} className="overflow-hidden" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} h={height} w={slideSize} className="shrink-0" />
        ))}
      </Flex>
    </DetailsBox>
  );
};

export { TrendingReviewCarouselSkeleton };
