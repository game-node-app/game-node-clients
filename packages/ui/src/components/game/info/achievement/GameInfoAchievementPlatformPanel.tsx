import {
  ACHIEVEMENT_TROPHY_COLORS,
  AchievementGroupProgress,
} from "#@/components/game/achievement/util/achievementStore";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GameProgressBar } from "#@/components/game/info/layout/GameProgressBar";
import { getServerStoredIcon } from "#@/util";
import { Image } from "@mantine/core";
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
 * "Progresso por plataforma" side panel of the achievements tab: every store
 * that has achievements for the game, its progress and, for PlayStation, the
 * trophy breakdown.
 */
export function GameInfoAchievementPlatformPanel({
  stores,
}: GameInfoAchievementPlatformPanelProps) {
  const { t } = useTranslation();

  if (stores.length === 0) return null;

  return (
    <GamePanel title={t("game.page.achievements.platformProgress")}>
      {stores.map((store) => {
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
              <Image
                src={getServerStoredIcon(store.group.iconName)}
                alt=""
                className="size-4 shrink-0 object-contain"
              />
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
              <div className="flex flex-col gap-1">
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
