import { GameInfoOverviewAchievements } from "#@/components/game/info/overview/GameInfoOverviewAchievements";
import { GameInfoOverviewDetails } from "#@/components/game/info/overview/GameInfoOverviewDetails";
import { GameInfoOverviewPlaytime } from "#@/components/game/info/overview/GameInfoOverviewPlaytime";
import { GameInfoOverviewProgress } from "#@/components/game/info/overview/GameInfoOverviewProgress";
import { GameInfoOverviewRelated } from "#@/components/game/info/overview/GameInfoOverviewRelated";
import { GameInfoOverviewScreenshots } from "#@/components/game/info/overview/GameInfoOverviewScreenshots";
import { GameInfoOverviewSummary } from "#@/components/game/info/overview/GameInfoOverviewSummary";
import { GameInfoOverviewTimeToBeat } from "#@/components/game/info/overview/GameInfoOverviewTimeToBeat";
import { GameInfoTabValue } from "#@/components/game/info/GameInfoTabs";
import { GameInfoTabLayout } from "#@/components/game/info/layout/GameInfoTabLayout";
import { GameUserRatingCard } from "#@/components/game/info/layout/GameUserRatingCard";

export interface GameInfoOverviewScreenProps {
  gameId: number;
  /**
   * Switches the game page tab. The overview uses it for the "Ver todas"
   * action of the achievements block.
   */
  onNavigate?: (tab: GameInfoTabValue) => void;
}

/**
 * Overview tab of the game page.
 *
 * Desktop: a 760 px main column (summary, screenshots, your progress, your
 * sessions, achievements + rarest cards) and a 360 px side column (details,
 * user rating, time to beat), with similar games and the other relations full
 * width below. From `2xl` the page is wider and the side column grows to 400 px.
 *
 * Mobile: one column in the design's order, which interleaves both desktop
 * columns — summary, screenshots, time to beat, details, user rating, progress,
 * sessions, achievements, similar games. `GameInfoTabLayout`'s
 * `flattenOnMobile` plus the `order-*` classes below produce it without a
 * second composition; the `lg:order-*` classes restore the desktop order
 * inside each column.
 */
export function GameInfoOverviewScreen({
  gameId,
  onNavigate,
}: GameInfoOverviewScreenProps) {
  return (
    <div
      className="flex w-full min-w-0 flex-col gap-4"
      data-slot="game-overview-screen"
    >
      <GameInfoTabLayout
        flattenOnMobile
        className="gap-3 lg:gap-6"
        main={
          <>
            <GameInfoOverviewSummary gameId={gameId} className="order-1" />
            <GameInfoOverviewScreenshots gameId={gameId} className="order-2" />
            <GameInfoOverviewProgress gameId={gameId} className="order-6" />
            <GameInfoOverviewPlaytime gameId={gameId} className="order-7" />
            <GameInfoOverviewAchievements
              gameId={gameId}
              className="order-8"
              onNavigate={() => onNavigate?.(GameInfoTabValue.achievements)}
            />
          </>
        }
        side={
          <>
            <GameInfoOverviewTimeToBeat
              gameId={gameId}
              className="order-3 lg:order-3"
            />
            <GameInfoOverviewDetails
              gameId={gameId}
              className="order-4 lg:order-1"
            />
            <div className="order-5 lg:order-2" data-slot="overview-rating">
              <GameUserRatingCard gameId={gameId} variant="overview" />
            </div>
          </>
        }
      />
      <GameInfoOverviewRelated key={gameId} gameId={gameId} />
    </div>
  );
}
