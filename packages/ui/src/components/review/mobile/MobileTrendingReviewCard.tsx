import { RippleEffect } from "#@/components/general/RippleEffect";
import { Box, Group, Image, Skeleton, Stack, Text } from "@mantine/core";
import { useGame } from "#@/components/game/hooks/useGame";
import { GAME_COVER_PLACEHOLDER, useGameCoverImage } from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { UserAvatarGroup } from "#@/components/general/avatar/UserAvatarGroup";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { GameRating } from "#@/components/general/input/GameRating";
import { useReview } from "#@/components/review/hooks/useReview";
import { hasReviewContent } from "#@/components/review/util/hasReviewContent";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { ContentTranslationSwap, ContentTranslationToggle } from "#@/components/translation/view/ContentTranslationToggle";
import { cn, Link } from "#@/util";
import { FindTranslationsRequestDto } from "@repo/wrapper/server";
import { useCallback, useState } from "react";

interface Props {
  reviewId: string;
}

/**
 * Review-first card: the written opinion is the content, the game is context.
 * Rating-only reviews are filtered out by the carousel, and also render
 * nothing here as a safety net.
 */
const MobileTrendingReviewCard = ({ reviewId }: Props) => {
  const reviewQuery = useReview(reviewId, { refetchOnMount: false });
  const gameId = reviewQuery.data?.gameId;
  const gameQuery = useGame(
    gameId,
    {
      relations: {
        cover: true,
      },
    },
    { ownerUserId: reviewQuery.data?.profileUserId },
  );
  const cover = useGameCoverImage(gameQuery.data, ImageSize.COVER_BIG);

  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: reviewId,
    content: reviewQuery.data?.content,
  });

  // The card keeps its height, so on a tight card the clamped text gives up
  // space and its line-clamp ellipsis can fall outside the visible box. Measure
  // it to fade the cut edge, which keeps the "more text" cue on screen.
  const [isTextClipped, setIsTextClipped] = useState(false);
  // A stable ref callback: the swap remounts when the shown version changes.
  const observeText = useCallback((node: HTMLDivElement | null) => {
    const viewport = node?.parentElement;
    if (!node || !viewport) return;

    const measure = () =>
      setIsTextClipped(node.offsetHeight - viewport.clientHeight > 1);
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  if (reviewQuery.isLoading || gameQuery.isLoading) {
    return <Skeleton className={"w-full h-full"} />;
  } else if (
    reviewQuery.data == undefined ||
    gameQuery.data == undefined ||
    !hasReviewContent(reviewQuery.data.content)
  ) {
    return null;
  }

  return (
    <Stack
      className={
        "bg-paper-2 p-4 gap-3 rounded-lg w-full h-full relative ion-activatable justify-between"
      }
    >
      <RippleEffect className={"rounded-lg"} />
      <Stack className={"gap-3 min-h-0"}>
        <Group className={"w-full flex-nowrap justify-between gap-2"}>
          <Box className={"relative z-10 min-w-0"}>
            <UserAvatarGroup
              groupProps={{ gap: "xs" }}
              avatarProps={{ size: "sm" }}
              textProps={{
                lineClamp: 1,
                size: "sm",
                fw: 600,
              }}
              userId={reviewQuery.data.profileUserId}
            />
          </Box>
          <GameRating value={reviewQuery.data.rating} size={"sm"} />
        </Group>
        {/* The only part allowed to give up space: the card keeps its height, so
            the translation line under the text can never reach the row below. */}
        <ContentTranslationSwap
          translation={translation}
          className={cn(
            "min-h-0 overflow-hidden",
            isTextClipped &&
              "[mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)]", // theme-exempt: mask alpha, paints no color
          )}
        >
          <div ref={observeText}>
            <RichTextContent
              content={translation.content}
              className={
                translation.isAvailable
                  ? "w-full line-clamp-4 text-sm leading-relaxed [&_a]:relative [&_a]:z-10 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0"
                  : "w-full line-clamp-6 text-sm leading-relaxed [&_a]:relative [&_a]:z-10 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0"
              }
            />
          </div>
        </ContentTranslationSwap>
        {/* Above the card-wide link overlay so the switch stays tappable. */}
        <ContentTranslationToggle
          translation={translation}
          className="relative z-10 shrink-0"
        />
      </Stack>
      <Group
        className={
          "shrink-0 flex-nowrap gap-3 pt-3 border-t border-paper-4 border-solid border-0"
        }
      >
        <Image
          alt=""
          src={cover.src ?? GAME_COVER_PLACEHOLDER}
          onError={cover.onError}
          radius={"sm"}
          className={"aspect-[264/354] w-9 shrink-0"}
        />
        <Link
          href={`/game/${gameId}?reviewId=${reviewId}`}
          className={
            "min-w-0 flex-1 after:absolute after:inset-0 after:content-['']"
          }
        >
          <Text lineClamp={1} size={"sm"} fw={600}>
            {gameQuery.data.name}
          </Text>
        </Link>
      </Group>
    </Stack>
  );
};

export { MobileTrendingReviewCard };
