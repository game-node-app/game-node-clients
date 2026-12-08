import {
  ACHIEVEMENT_TROPHY_COLORS,
  AchievementGroupProgress,
} from "#@/components/game/achievement/util/achievementStore";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GameProgressBar } from "#@/components/game/info/layout/GameProgressBar";
import { getServerStoredIcon } from "#@/util";
import { useTranslation } from "@repo/locales";
import { GameAchievementGroupDto } from "@repo/wrapper/server";

/** One store row of the "Progresso por plataforma" panel. */
export interface GameAchievementStoreSummary {
  group: Pick<
    GameAchievementGroupDto,
    "source" | "sourceName" | "sourceAbbreviatedName" | "iconName"
  >;
  label: string;
  progress: AchievementGroupProgress;
  /** False when the viewer's progress on this store is unknown. */
  linked: boolean;
}

export interface GameInfoAchievementPlatformPanelProps {
  stores: GameAchievementStoreSummary[];
}

const TROPHY_LABEL_KEYS = {
  platinum: "game.page.achievements.trophies.platinum",
  gold: "game.page.achievements.trophies.gold",
  silver: "game.page.achievements.trophies.silver",
  bronze: "game.page.achievements.trophies.bronze",
} as const;

/**
 * Store logo of the panel, painted with the row's text colour as a solid
 * silhouette (the design uses monochrome store marks).
 */
function StoreMark({ iconName }: { iconName: string }) {
  const src = getServerStoredIcon(iconName);

  return (
    <span
      aria-hidden
      className="block size-4 shrink-0 bg-current"
      data-slot="game-achievement-store-mark"
      data-icon={iconName}
      style={{
        maskImage: `url("${src}")`,
        maskSize: "contain",
        maskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskImage: `url("${src}")`,
        WebkitMaskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

/**
 * "Progresso por plataforma" side panel of the achievements tab: one block per
 * store whose progress is known (signed in and store linked), with the store
 * total and, for PlayStation, the trophy breakdown. When no store has progress
 * to show (signed out, nothing imported) it falls back to the public catalogue
 * totals without progress bars, mirroring the progress card of the tab.
 */
export function GameInfoAchievementPlatformPanel({
  stores,
}: GameInfoAchievementPlatformPanelProps) {
  const { t } = useTranslation();

  const hasLinkedProgress = stores.some((store) => store.linked);
  const visibleStores = hasLinkedProgress
    ? stores.filter((store) => store.linked)
    : stores;

  if (visibleStores.length === 0) return null;

  return (
    <GamePanel
      title={
        <span className="text-[15px]">
          {t("game.page.achievements.platformProgress")}
        </span>
      }
      className="lg:p-5"
      contentClassName="gap-4"
    >
      {visibleStores.map((store) => {
        const source = Number(store.group.source);
        const { progress, linked } = store;
        const value = !linked
          ? t("game.page.achievements.totalCount", { count: progress.total })
          : progress.hasGamerscore
            ? t("game.page.achievements.gamerscore", {
                obtained: progress.gamerscoreObtained,
                total: progress.gamerscoreTotal,
              })
            : t("game.page.achievements.obtainedOfTotal", {
                obtained: progress.obtained,
                total: progress.total,
              });

        return (
          <div
            key={source}
            className="flex flex-col gap-2"
            data-slot="game-achievement-store-progress"
            data-source={source}
            data-linked={linked || undefined}
          >
            <div className="flex items-center gap-2">
              <StoreMark iconName={store.group.iconName} />
              <span className="min-w-0 truncate text-[14px] font-medium text-foreground">
                {store.label}
              </span>
              <span aria-hidden className="min-w-0 flex-1" />
              <span className="shrink-0 text-[13px] font-semibold text-foreground">
                {value}
              </span>
            </div>
            {linked && (
              <GameProgressBar
                value={progress.percentage}
                height={6}
                label={t("game.page.achievements.storeProgressLabel", {
                  store: store.label,
                })}
              />
            )}
            {linked && source === GameAchievementGroupDto.source._36 && (
              <div className="flex flex-col gap-2">
                {progress.trophies.map((trophy) => (
                  <div
                    key={trophy.type}
                    className="flex items-center gap-2"
                    data-slot="game-achievement-trophy"
                    data-trophy={trophy.type}
                  >
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: ACHIEVEMENT_TROPHY_COLORS[trophy.type],
                      }}
                    />
                    <span className="text-[13px] text-dimmed-2">
                      {t(TROPHY_LABEL_KEYS[trophy.type])}
                    </span>
                    <span aria-hidden className="min-w-0 flex-1" />
                    <span className="text-[13px] font-semibold text-foreground">
                      {trophy.obtained}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </GamePanel>
  );
}
