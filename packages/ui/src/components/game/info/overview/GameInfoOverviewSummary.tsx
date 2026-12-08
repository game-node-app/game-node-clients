import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

export interface GameInfoOverviewSummaryProps {
  gameId: number;
  className?: string;
}

/**
 * Characters that fit in the four lines the mobile design clamps the summary
 * to, used to decide whether the "read more" toggle is meaningful.
 */
const SUMMARY_CLAMP_THRESHOLD = 180;

/** "Resumo" panel: the game's summary, clamped on mobile with a read-more. */
export function GameInfoOverviewSummary({
  gameId,
  className,
}: GameInfoOverviewSummaryProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const game = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO).data;

  const summary = game?.summary?.trim();
  if (!summary) return null;

  // The clamp and the toggle are mobile-only, done in CSS so the server and
  // client markup match.
  const canClamp = summary.length > SUMMARY_CLAMP_THRESHOLD;

  return (
    <div className={className} data-slot="overview-summary">
      <GamePanel
        title={t("game.details.summary")}
        contentClassName="gap-3 lg:gap-4"
      >
        <p
          className={cn(
            "text-[14px] leading-[22px] text-dimmed-2 lg:max-w-[88ch] lg:text-[15px] lg:leading-6",
            canClamp && !expanded && "line-clamp-4 lg:line-clamp-none",
          )}
          data-slot="overview-summary-text"
        >
          {summary}
        </p>
        {canClamp && (
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            className="self-start text-[13px] font-medium text-brand lg:hidden"
            data-slot="overview-summary-toggle"
          >
            {expanded
              ? t("game.page.overview.readLess")
              : t("game.page.overview.readMore")}
          </button>
        )}
      </GamePanel>
    </div>
  );
}
