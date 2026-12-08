import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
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
        "flex w-full min-w-0 flex-col gap-2 rounded-sm bg-paper-2",
        className,
      )}
      data-slot="game-review-card"
    >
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
          <span className="truncate text-[14px] font-medium text-chalk">
            {username}
          </span>
        </Link>
        <ReviewListItemDropdownButton
          review={review}
          onEditStart={onEditStart}
          compact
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
              <RichTextContent
                content={translation.content}
                className="text-[12px] leading-relaxed text-chalk"
              />
            </ContentTranslationSwap>
          </Spoiler>
          <ContentTranslationToggle translation={translation} />
        </div>
      )}

      <footer className="flex min-h-10 flex-wrap items-center justify-between gap-2 border-t border-solid border-paper-1 px-2 py-1">
        <GameStarRating value={review.rating} size={16} />
        <div className="flex flex-nowrap items-center gap-4">
          <ReviewListItemComments review={review} />
          <ItemLikesButton
            sourceId={review.id}
            sourceType={StatisticsSourceRequestDto.sourceType.REVIEW}
          />
        </div>
      </footer>
    </article>
  );
}
