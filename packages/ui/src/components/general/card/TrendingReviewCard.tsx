import { useOnMobile } from "#@/components";
import { buildPresenterComponent } from "#@/context";
import { Link } from "#@/util";
import { MEDIA_BUTTON_STYLE } from "#@/theme/mediaSurface";
import { Box, Button, Group, Paper, Skeleton } from "@mantine/core";
import { FindTranslationsRequestDto } from "@repo/wrapper/server";
import { getSizedImageUrl, ImageSize, useGame } from "../../game";
import { useReview } from "../../review";
import { useContentTranslation } from "../../translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "../../translation/view/ContentTranslationToggle";
import { useUserProfile } from "../../profile/hooks/useUserProfile";
import { UserAvatarGroup } from "../avatar";
import { RichTextContent } from "../editor/RichTextContent";
import {
  countReviewCaptureIds,
  stripReviewCaptureMarkers,
} from "../../review/captures/reviewCaptureContentModel";
import { hasReviewContent } from "../../review/util/hasReviewContent";
import { useTranslation } from "@repo/locales";
import { GameRating } from "../input";

export interface ReviewCardProps {
  reviewId: string;
}

/**
 * Inspired by:
 * https://ui.mantine.dev/component/cards-carousel/
 *
 * @param review
 * @param backgroundUrl
 * @constructor
 */
const DEFAULT_TrendingReviewCard = ({ reviewId }: ReviewCardProps) => {
  useOnMobile();
  const { t } = useTranslation();
  const reviewQuery = useReview(reviewId, { refetchOnMount: false });
  const gameId = reviewQuery.data?.gameId;
  // Start author profile reads together right after the batched review query so
  // `useUserProfile`'s batch loader merges them into one `/profile/all` call
  // instead of waiting for staggered per-card game reads to finish.
  useUserProfile(reviewQuery.data?.profileUserId);
  const gameQuery = useGame(
    gameId,
    {
      relations: {
        cover: true,
      },
    },
    { ownerUserId: reviewQuery.data?.profileUserId },
  );

  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: reviewId,
    content: reviewQuery.data?.content,
    authorId: reviewQuery.data?.profileUserId,
  });

  if (reviewQuery.isLoading || gameQuery.isLoading) {
    return <Skeleton h={"100%"} />;
  } else if (reviewQuery.data == undefined || gameQuery.data == undefined) {
    return null;
  }

  const profileUserId = reviewQuery.data?.profileUserId;

  const backgroundUrl = getSizedImageUrl(
    gameQuery.data.cover?.url,
    ImageSize.COVER_BIG_2X,
  );
  const displayContent = stripReviewCaptureMarkers(translation.content);
  const captureCount = Math.max(
    reviewQuery.data.captures?.length ?? 0,
    countReviewCaptureIds(reviewQuery.data.content),
  );
  const hasTextContent = hasReviewContent(displayContent);

  return (
    <Paper
      style={{
        backgroundColor: "var(--gn-media-fade)",
      }}
      className={
        "relative w-full h-full flex flex-col justify-between items-start overflow-hidden p-xl rounded-md shadow-md z-0"
      }
    >
      {backgroundUrl && (
        // A lazy image instead of a CSS background: off-screen carousel slides
        // no longer download their cover with the first paint.
        <img
          src={backgroundUrl}
          alt=""
          loading="lazy"
          decoding="async"
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full rounded-[inherit] object-cover"
        />
      )}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-media-content-scrim"
      />
      <div className="relative w-full media-ink">
        <Group className={"w-full justify-between flex-nowrap"}>
          <Box className={"max-w-64"}>
            <UserAvatarGroup
              avatarProps={{
                size: "lg",
              }}
              userId={profileUserId}
              textProps={{ c: "var(--gn-media-text)" }}
            />
          </Box>

          <GameRating value={reviewQuery.data.rating} size={"lg"} />
        </Group>

        <ContentTranslationSwap translation={translation}>
          {hasTextContent ? (
            <RichTextContent
              className={"line-clamp-[8]"}
              content={displayContent}
            />
          ) : captureCount > 0 ? (
            <p className={"m-0 line-clamp-[8]"}>
              {t("reviews.captures.previewCount", { count: captureCount })}
            </p>
          ) : null}
        </ContentTranslationSwap>
        <ContentTranslationToggle translation={translation} tone="media" />
      </div>
      <Link href={`/game/${gameId}`}>
        <Button
          variant="white"
          color="dark"
          className={"z-10"}
          style={MEDIA_BUTTON_STYLE}
        >
          Visit
        </Button>
      </Link>
    </Paper>
  );
};

const TrendingReviewCard = buildPresenterComponent(
  "TrendingReviewCard",
  DEFAULT_TrendingReviewCard,
);

export { TrendingReviewCard };
