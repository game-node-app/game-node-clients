import { buildPresenterComponent } from "#@/context";
import { cn, Link } from "#@/util";
import { CUT_CORNERS } from "../cut/cutCorners";
import { useTranslation } from "@repo/locales";
import { useCallback, useState } from "react";
import { Box, Group, Image, Skeleton, Text } from "@mantine/core";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import { FindTranslationsRequestDto } from "@repo/wrapper/server";
import { getSizedImageUrl, ImageSize, useGame } from "../../game";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "../../game/hooks/useGameCoverImage";
import { useReview } from "../../review";
import { useContentTranslation } from "../../translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "../../translation/view/ContentTranslationToggle";
import { UserAvatarGroup } from "../avatar";
import { RichTextContent } from "../editor/RichTextContent";
import { GameRating } from "../input";

export interface ReviewCardProps {
  reviewId: string;
  /** Lifted so the carousel can grow its height to fit the expanded text. */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

/**
 * Review-first card. References (Mobbin): Klook "What travelers say" (clamped
 * quote + product strip footer), Letterboxd "Popular this week" (poster as
 * context, the opinion is the content) and LinkedIn learner reviews (author +
 * rating header, fixed height, truncated body).
 *
 * The written opinion is the content; the game is context in a footer strip
 * that also carries the link, so there is no cover behind the text.
 */
const DEFAULT_TrendingReviewCard = ({
  reviewId,
  expanded = false,
  onExpandedChange,
}: ReviewCardProps) => {
  const { t } = useTranslation();
  const reviewQuery = useReview(reviewId, { refetchOnMount: false });
  const gameId = reviewQuery.data?.gameId;
  const gameQuery = useGame(
    gameId,
    {
      relations: {
        cover: true,
        screenshots: true,
        artworks: true,
      },
    },
    { ownerUserId: reviewQuery.data?.profileUserId },
  );
  const cover = useGameCoverImage(gameQuery.data, ImageSize.COVER_BIG);

  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: reviewId,
    content: reviewQuery.data?.content,
    authorId: reviewQuery.data?.profileUserId,
  });

  // Stable pick (no random) so SSR and the client render the same image.
  const stripImageUrl = getSizedImageUrl(
    gameQuery.data?.screenshots?.[0]?.url ?? gameQuery.data?.artworks?.[0]?.url,
    ImageSize.SCREENSHOT_BIG,
  );

  // Only offer "See more" when the text is actually cut by the card height.
  const [isTextClipped, setIsTextClipped] = useState(false);
  // Stable ref callback: the swap remounts when the shown version changes.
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
    return <Skeleton h={"100%"} />;
  } else if (reviewQuery.data == undefined || gameQuery.data == undefined) {
    return null;
  }

  return (
    <div
      className={cn(
        CUT_CORNERS,
        "relative flex h-full w-full flex-col overflow-hidden bg-paper-2 text-[var(--gn-text)] shadow-md transition-colors hover:bg-paper-3",
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-3 pt-4">
        <Group className={"w-full flex-nowrap justify-between gap-2"}>
          <Box className={"min-w-0"}>
            <UserAvatarGroup
              groupProps={{ gap: "xs" }}
              avatarProps={{ size: "sm" }}
              textProps={{ lineClamp: 1, size: "sm", fw: 600 }}
              userId={reviewQuery.data.profileUserId}
            />
          </Box>
          <GameRating value={reviewQuery.data.rating} size={"sm"} />
        </Group>

        {/* The only part allowed to give up space. Clipped by height with a
            fade (line-clamp ignores lists and multi-paragraph reviews). */}
        <ContentTranslationSwap
          translation={translation}
          className={cn(
            "pt-1",
            !expanded &&
              "min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,black_calc(100%-2.5rem),transparent)]", // theme-exempt: mask alpha, paints no color
          )}
        >
          <div ref={observeText}>
            <RichTextContent
              content={translation.content}
              className={
                "text-[0.9375rem] leading-6 text-foreground [&_a]:relative [&_a]:z-10 [&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-0 [&_ul]:list-outside [&_ul]:space-y-2 [&_ul]:pl-4 [&_ol]:my-0 [&_ol]:space-y-2 [&_ol]:pl-4 [&_li]:my-0 [&_li]:pl-1 [&_li::marker]:text-muted [&_strong]:font-semibold"
              }
            />
          </div>
        </ContentTranslationSwap>
        {(isTextClipped || expanded) && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => onExpandedChange?.(!expanded)}
            className="relative z-10 inline-flex shrink-0 cursor-pointer items-center gap-1 self-start border-0 bg-transparent p-0 text-sm font-semibold text-accent hover:underline"
          >
            {expanded ? t("actions.showLess") : t("actions.seeMore")}
            <IconChevronDown
              size={14}
              aria-hidden
              className={cn(expanded && "rotate-180")}
            />
          </button>
        )}
        {/* Above the card-wide link overlay so the switch stays clickable. */}
        <ContentTranslationToggle
          translation={translation}
          className="relative z-10 shrink-0"
        />
      </div>

      <div className="media-ink relative shrink-0 overflow-hidden border-0 border-t border-solid border-paper-4 bg-paper-3">
        {stripImageUrl && (
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-3 bg-cover bg-center blur-md"
            style={{ backgroundImage: `url(${stripImageUrl})` }}
          />
        )}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-media-content-scrim"
        />
        <Group className={"relative flex-nowrap gap-3 px-4 py-3"}>
          <Image
            alt=""
            src={cover.src ?? GAME_COVER_PLACEHOLDER}
            onError={cover.onError}
            radius={"sm"}
            className={"aspect-[264/354] w-9 shrink-0 shadow-md"}
          />
          <Link
            href={`/game/${gameId}?reviewId=${reviewId}`}
            className={
              "min-w-0 flex-1 after:absolute after:inset-0 after:content-['']"
            }
          >
            <Text lineClamp={1} size={"sm"} fw={600} c="var(--gn-media-text)">
              {gameQuery.data.name}
            </Text>
          </Link>
          <IconChevronRight
            size={16}
            aria-hidden
            className="shrink-0 text-media-dim"
          />
        </Group>
      </div>
    </div>
  );
};

const TrendingReviewCard = buildPresenterComponent(
  "TrendingReviewCard",
  DEFAULT_TrendingReviewCard,
);

export { TrendingReviewCard };
