import {
  AchievementGroupProgress,
  formatAchievementRarity,
} from "#@/components/game/achievement/util/achievementStore";
import { GameProgressBar } from "#@/components/game/info/layout/GameProgressBar";
import { useTranslation } from "@repo/locales";

export interface GameInfoAchievementProgressPanelProps {
  /** Store name of the selected achievement source ("Steam", "PlayStation"). */
  storeLabel: string;
  progress: AchievementGroupProgress;
  /**
   * Whether the viewer's progress on this store is known (signed in and store
   * linked). When false only the catalogue total is shown.
   */
  linked: boolean;
}

/**
 * "Seu progresso na {store}" card of the achievements tab: catalogue total,
 * brand percentage and progress bar of the selected store.
 */
export function GameInfoAchievementProgressPanel({
  storeLabel,
  progress,
  linked,
}: GameInfoAchievementProgressPanelProps) {
  const { t, i18n } = useTranslation();
  const language = i18n?.resolvedLanguage || i18n?.language;

  return (
    <section
      className="flex w-full flex-col gap-2.5 rounded-xl border border-solid border-line bg-paper-7 p-4 lg:rounded-2xl lg:p-6"
      data-slot="game-achievement-progress"
    >
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-[13px] leading-tight text-dimmed-2">
            {linked
              ? t("game.page.achievements.progressOn", { store: storeLabel })
              : t("game.page.achievements.availableOn", { store: storeLabel })}
          </p>
          <p className="text-2xl leading-tight font-bold text-foreground">
            {linked
              ? t("game.page.achievements.obtainedOfTotal", {
                  obtained: progress.obtained,
                  total: progress.total,
                })
              : t("game.page.achievements.totalCount", {
                  count: progress.total,
                })}
          </p>
        </div>
        {linked && (
          <p className="shrink-0 text-[15px] font-semibold text-brand">
            {`${formatAchievementRarity(Math.round(progress.percentage), language)}%`}
          </p>
        )}
      </div>
      {linked && (
        <GameProgressBar
          value={progress.percentage}
          height={6}
          label={t("game.page.achievements.storeProgressLabel", {
            store: storeLabel,
          })}
        />
      )}
    </section>
  );
}
