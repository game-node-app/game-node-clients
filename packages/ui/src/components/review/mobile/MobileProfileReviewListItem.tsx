import { GameRow } from "#@/components/general/card";
import { CardSection } from "#@/components/preferences/list";
import { useTranslation } from "@repo/locales";
import { GameRating } from "#@/components/general/input/GameRating";
import { ProfileReviewListItemProps, useProfileReviewGame } from "#@/components/profile/review/ProfileReviewListItem";
import { ItemLikesButton } from "#@/components/statistics/input/ItemLikesButton";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { ContentTranslationSwap, ContentTranslationToggle } from "#@/components/translation/view/ContentTranslationToggle";
import {
  FindTranslationsRequestDto,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";

/** Plain-text excerpt of the review HTML, so the list doesn't mount a TipTap editor per item. */
function getReviewExcerpt(html: string | null | undefined): string {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(
    html.replace(/<\/(p|div|li|h[1-6])>/gi, " "),
    "text/html",
  );
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

/**
 * Own/other user's review in the reviews list: game row (the single link to the review), short
 * excerpt and likes.
 */
const MobileProfileReviewListItem = ({
  review,
}: ProfileReviewListItemProps) => {
  const { t } = useTranslation();
  const gameQuery = useProfileReviewGame(review);
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.REVIEW,
    sourceId: review.id,
    content: review.content,
  });
  const excerpt = getReviewExcerpt(translation.content);
  const reviewHref = `/game/${review.gameId}?tab=reviews&reviewId=${review.id}`;

  return (
    <CardSection>
      <GameRow
        game={gameQuery.data ?? review.game}
        title={gameQuery.data?.name ?? review.game?.name}
        meta={<GameRating value={review.rating} size="xs" />}
        href={reviewHref}
      />
      <div className="gn-row flex flex-col gap-2 px-3 pb-3 pt-3">
        <ContentTranslationSwap translation={translation}>
          <p className="m-0 line-clamp-3 text-sm leading-5 text-legacy-neutral-300 [overflow-wrap:anywhere]">
            {excerpt || t("review.messages.noContent")}
          </p>
        </ContentTranslationSwap>
        <div className="flex items-center justify-between gap-3">
          <ContentTranslationToggle translation={translation} />
          <ItemLikesButton
            className="ms-auto"
            sourceId={review.id}
            sourceType={StatisticsSourceRequestDto.sourceType.REVIEW}
          />
        </div>
      </div>
    </CardSection>
  );
};

export { MobileProfileReviewListItem, getReviewExcerpt };
