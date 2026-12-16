import { GameRating, ReviewListItemDropdownButton } from "#@/components";
import { UserAvatarGroup } from "#@/components/general/avatar/UserAvatarGroup";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { ReviewListItemComments } from "#@/components/review/view/ReviewListItemComments";
import { ItemLikesButton } from "#@/components/statistics/input/ItemLikesButton";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { Box, Divider, Flex, Group, Spoiler, Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  Review,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import { useState } from "react";

interface IReviewListViewProps {
  review: Review;
  onEditStart?: () => void;
}

const ReviewListItem = ({ review, onEditStart }: IReviewListViewProps) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const [isReadMore, setIsReadMore] = useState<boolean>(false);
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: review.id,
    content: review.content,
    authorId: review.profileUserId,
  });

  const profileUserId = review.profileUserId;
  const authorName = review.profile?.username ?? review.profile?.slug;

  const isScoreOnlyReview = review.content == null;

  return (
    <Group className={"w-full p-2 bg-paper-1 @container"}>
      <Group className={"w-full flex-wrap lg:flex-nowrap items-start gap-0"}>
        <Stack
          className={
            "w-full lg:w-2/12 items-start lg:items-center justify-start"
          }
        >
          <Box className={"w-full lg:w-11/12"}>
            <UserAvatarGroup
              groupProps={{
                wrap: onMobile ? "nowrap" : "wrap",
                pt: onMobile ? "xs" : "lg",
                gap: "xs",
                justify: onMobile ? "start" : "center",
              }}
              avatarProps={{
                size: onMobile ? "md" : "xl",
              }}
              withHorizontalBreak={!onMobile}
              userId={profileUserId}
            />
          </Box>
        </Stack>
        <Stack
          className={"w-full lg:w-10/12 gap-2"}
          data-score-only={isScoreOnlyReview ? "true" : "false"}
        >
          {isScoreOnlyReview ? (
            <GameRating value={review.rating} size={"xl"} mt={"lg"} />
          ) : (
            <>
              <Spoiler
                hideLabel={t("actions.showLess")}
                showLabel={t("actions.showMore")}
                expanded={isReadMore}
                onExpandedChange={setIsReadMore}
                maxHeight={300}
              >
                <ContentTranslationSwap translation={translation}>
                  <RichTextContent
                    content={translation.content}
                    className={"w-full"}
                  />
                </ContentTranslationSwap>
              </Spoiler>
              <ContentTranslationToggle translation={translation} />
            </>
          )}
        </Stack>
      </Group>
      <Flex className={"justify-end w-full"}>
        <Stack className={"w-full lg:w-10/12"}>
          <Divider className={"w-full mt-auto"} />
          <Group
            className={
              "w-full flex-nowrap justify-between data-[score-only=true]:justify-end"
            }
          >
            <GameRating
              value={review.rating}
              className={"data-[score-only=true]:hidden"}
              size={"lg"}
              data-score-only={isScoreOnlyReview ? "true" : "false"}
            />
            <Group className={"flex-nowrap flex-grow justify-end"}>
              <Group className={"gap-1"}>
                <ReviewListItemComments review={review} />
                <ItemLikesButton
                  sourceId={review.id}
                  sourceType={StatisticsSourceRequestDto.sourceType.REVIEW}
                />
              </Group>

              <ReviewListItemDropdownButton
                review={review}
                onEditStart={onEditStart}
                ariaLabel={
                  authorName
                    ? t("reviews.feed.actions.reviewActions", {
                        username: authorName,
                      })
                    : undefined
                }
              />
            </Group>
          </Group>
        </Stack>
      </Flex>
    </Group>
  );
};

export { ReviewListItem };
