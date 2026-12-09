import { GameInfoReviewList } from "#@/components/game/info/review/GameInfoReviewList";
import { GameInfoReviewEditorView } from "#@/components/game/info/review/editor/GameInfoReviewEditorView";
import { GameInfoTabLayout } from "#@/components/game/info/layout/GameInfoTabLayout";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GameUserRatingCard } from "#@/components/game/info/layout/GameUserRatingCard";
import { useTranslation } from "@repo/locales";

export interface GameInfoReviewScreenProps {
  gameId: number;
  /** `?reviewId=` deep link, forwarded to the community list. */
  targetReviewId?: string;
}

/**
 * Reviews tab of the game page: the viewer's own review panel and the
 * community list (main), with the score card and the "About reviews" note on
 * the side. On mobile the score card leads, as in the design.
 */
export function GameInfoReviewScreen({
  gameId,
  targetReviewId,
}: GameInfoReviewScreenProps) {
  const { t } = useTranslation();

  if (!gameId) return null;

  return (
    <GameInfoTabLayout
      mobileOrder="side-first"
      main={
        <div className="flex w-full min-w-0 flex-col gap-3 lg:gap-4">
          <GameInfoReviewEditorView
            key={`own-review-${gameId}`}
            gameId={gameId}
            variant="panel"
          />
          <GameInfoReviewList
            key={`community-reviews-${gameId}`}
            gameId={gameId}
            targetReviewId={targetReviewId}
          />
        </div>
      }
      side={
        <div className="flex w-full flex-col gap-3 lg:gap-4">
          <GameUserRatingCard gameId={gameId} variant="reviews" />
          <GamePanel
            title={t("game.page.reviews.about.title")}
            className="hidden lg:flex lg:gap-2"
          >
            <p className="text-[13px] leading-5 text-muted">
              {t("game.page.reviews.about.description")}
            </p>
          </GamePanel>
        </div>
      }
    />
  );
}
