import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { IconMessages } from "@tabler/icons-react";
import { ReviewListItemComments } from "#@/components/review/view/ReviewListItemComments";
import { ReviewListItemDropdownButton } from "#@/components/review/view/ReviewListItemDropdownButton";
import { hasReviewContent } from "#@/components/review/util/hasReviewContent";
import { ItemLikesButton } from "#@/components/statistics/input/ItemLikesButton";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn, Link } from "#@/util";
import { Spoiler } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  Review,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import { useState } from "react";

export interface GameReviewCardProps {
  review: Review;
  /** Opens the review editor; only passed for the viewer's own review. */
  onEditStart?: () => void;
  className?: string;
}

/**
 * Review of the game page (`Card/Review list item` in Figma): author row with
 * the actions menu, the text and a footer with the stars, comments and likes.
 * Used for the viewer's own review and for every community review.
 */
export function GameReviewCard({
  review,
  onEditStart,
  className,
}: GameReviewCardProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: review.id,
    content: review.content,
  });

  const username = review.profile?.username;
  const hasContent = hasReviewContent(review.content);

  return (
    <article
      className={cn(
        "flex w-full min-w-0 flex-col gap-2 overflow-clip rounded-sm bg-paper-2",
        className,
      )}
      data-slot="game-review-card"
    >
      {/* Figma: p4 header with a 24 px avatar, 8 gap and the actions menu. */}
      <header className="flex items-center justify-between gap-2 p-1">
        <Link
          href={`/profile/${review.profileUserId}`}
          className="flex min-w-0 items-center gap-2"
        >
          <UserAvatar
            userId={review.profileUserId}
            profile={review.profile}
            size={24}
            radius="xl"
          />
          <span className="truncate text-[14px] leading-4 font-medium text-foreground">
            {username}
          </span>
        </Link>
        <ReviewListItemDropdownButton
          review={review}
          onEditStart={onEditStart}
          compact
          ariaLabel={
            username
              ? t("reviews.feed.actions.reviewActions", { username })
              : undefined
          }
        />
      </header>

      {hasContent && (
        <div className="flex min-w-0 flex-col gap-2 px-1">
          <Spoiler
            hideLabel={t("actions.showLess")}
            showLabel={t("actions.showMore")}
            expanded={expanded}
            onExpandedChange={setExpanded}
            maxHeight={260}
          >
            <ContentTranslationSwap translation={translation}>
              {/* Editors inject paragraphs (`all: revert` gives them 1em
                  margins); the Figma card is a plain 12/14 text block. */}
              <RichTextContent
                content={translation.content}
                className="text-[12px] leading-[14px] text-foreground [&_.ProseMirror>*]:my-0 [&_.ProseMirror>*+*]:mt-3.5"
              />
            </ContentTranslationSwap>
          </Spoiler>
          <ContentTranslationToggle translation={translation} />
        </div>
      )}

      {/* Figma: 40 px footer, 8 px gutters, 16 px stars and 20 px action icons
          with a 16 gap. The shared action buttons carry their own hit area, so
          the row cancels it to keep the icons at the design distance. */}
      <footer className="flex h-10 items-center justify-between gap-2 border-t border-solid border-line px-2">
        <GameStarRating value={review.rating} size={16} className="gap-2" />
        <div className="-mr-2 flex flex-nowrap items-center [&_svg]:size-5">
          <ReviewListItemComments
            review={review}
            commentsIcon={<IconMessages size={18} stroke={1.5} />}
          />
          <ItemLikesButton
            sourceId={review.id}
            sourceType={StatisticsSourceRequestDto.sourceType.REVIEW}
          />
        </div>
      </footer>
    </article>
  );
}
