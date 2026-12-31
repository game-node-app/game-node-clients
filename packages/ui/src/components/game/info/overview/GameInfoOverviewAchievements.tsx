import { getAchievementIconUrl } from "#@/components/game/achievement/util/getAchievementIconUrl";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { GameAchievementExtendedGroup } from "#@/components/game/achievement/hooks/useGameAchievementsV2";
import { useGameAchievementsV2 } from "#@/components/game/achievement/hooks/useGameAchievementsV2";
import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GameProgressBar } from "#@/components/game/info/layout/GameProgressBar";
import { getServerStoredIcon } from "#@/util";
import { Image } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { GameAchievementWithObtainedInfo } from "@repo/wrapper/server";
import { cn } from "#@/util/cn";

/** Achievement cards shown beside the panel: 2 on desktop, 1 on mobile. */
const OVERVIEW_ACHIEVEMENT_CARD_COUNT = 2;

interface AchievementWithSource {
  achievement: GameAchievementWithObtainedInfo;
  sourceName: string;
}

const rarestFirst = (a: AchievementWithSource, b: AchievementWithSource) => {
  const aRarity =
    a.achievement.steamDetails?.globalPercentage ??
    a.achievement.retroAchievementsDetails?.globalPercentage ??
    Infinity;
  const bRarity =
    b.achievement.steamDetails?.globalPercentage ??
    b.achievement.retroAchievementsDetails?.globalPercentage ??
    Infinity;
  if (aRarity !== bRarity) return aRarity - bRarity;
  return (b.achievement.obtainedAt ?? "").localeCompare(
    a.achievement.obtainedAt ?? "",
  );
};

export interface GameInfoOverviewAchievementsProps {
  gameId: number;
  className?: string;
  /** Invoked by "Ver todas"; the page switches to the achievements tab. */
  onNavigate?: () => void;
}

/**
 * "Conquistas" block (signed-in viewers): one progress row per store the game
 * has achievements on, plus the viewer's rarest obtained achievements.
 */
export function GameInfoOverviewAchievements({
  gameId,
  className,
  onNavigate,
}: GameInfoOverviewAchievementsProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const userId = useUserId();
  const groups = useGameAchievementsV2(userId, gameId).data;
  const game = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO).data;

  if (!userId) return null;

  // One row per store (Steam, Xbox, PlayStation…): stores list the same game
  // separately, so each keeps its own progress. Stores where the viewer has
  // the most obtained achievements come first; ties keep the API order.
  const stores = (groups ?? [])
    .filter((group) => group.achievements.length > 0)
    .map((group) => ({
      group,
      total: group.achievements.length,
      obtained: group.achievements.filter(
        (achievement) => achievement.isObtained,
      ).length,
    }))
    .sort((a, b) => b.obtained - a.obtained);
  if (stores.length === 0) return null;

  const obtainedWithSource: AchievementWithSource[] = (groups ?? [])
    .flatMap((group: GameAchievementExtendedGroup) =>
      group.achievements
        .filter((achievement) => achievement.isObtained)
        .map((achievement) => ({
          achievement,
          sourceName: group.sourceName ?? group.sourceAbbreviatedName,
        })),
    )
    .sort(rarestFirst)
    .slice(0, OVERVIEW_ACHIEVEMENT_CARD_COUNT);

  return (
    <div
      className={cn("flex flex-col gap-3 lg:gap-4", className)}
      data-slot="overview-achievements"
    >
      <GamePanel
        title={t("game.tabs.achievements")}
        action={
          <button
            type="button"
            onClick={() => onNavigate?.()}
            className="text-[13px] font-medium text-brand"
          >
            {t("game.page.panel.viewAll")}
          </button>
        }
        contentClassName="gap-4"
      >
        {stores.map(({ group, total, obtained }) => {
          const storeName = group.sourceName ?? group.sourceAbbreviatedName;
          const countLabel = t("game.achievement.totalCount", {
            totalObtained: obtained,
            total,
          });

          return (
            <div
              key={group.source}
              className="flex flex-col gap-3"
              data-slot="overview-achievement-store"
            >
              <div className="flex items-center gap-2">
                {group.iconName ? (
                  <Image
                    src={getServerStoredIcon(group.iconName)}
                    alt={storeName}
                    fit="contain"
                    className="size-4 lg:size-[18px]"
                  />
                ) : null}
                <span className="text-[13px] font-medium text-foreground">
                  {storeName}
                </span>
                <div className="flex-1" />
                <span className="text-[13px] font-semibold text-foreground">
                  {countLabel}
                </span>
              </div>
              <GameProgressBar
                value={(obtained / total) * 100}
                height={6}
                label={`${storeName}: ${countLabel}`}
              />
            </div>
          );
        })}
      </GamePanel>

      {obtainedWithSource.length > 0 && (
        <div
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          data-slot="overview-achievement-cards"
        >
          {obtainedWithSource.map(({ achievement, sourceName }, index) => {
            const rarity =
              achievement.steamDetails?.globalPercentage ??
              achievement.retroAchievementsDetails?.globalPercentage;
            const rarityPercent =
              rarity != null
                ? new Intl.NumberFormat(locale, {
                    maximumFractionDigits: 1,
                  }).format(rarity)
                : undefined;

            return (
              <article
                key={`${achievement.source}-${achievement.externalId}`}
                className={cn(
                  "flex items-center gap-4 rounded-xl border border-solid border-line bg-paper-0 p-4",
                  index > 0 && "hidden lg:flex",
                )}
                data-slot="overview-achievement-card"
              >
                <img
                  src={getAchievementIconUrl(achievement.iconUrl)}
                  alt=""
                  className="h-[47px] w-10 shrink-0 rounded-sm object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-[14px] font-semibold text-foreground">
                    {achievement.name}
                  </span>
                  <span className="text-[12px] text-dimmed-2">
                    {[game?.name, sourceName].filter(Boolean).join(" · ")}
                  </span>
                  {rarityPercent != undefined && (
                    <span className="text-[12px] text-brand-3">
                      {t("game.page.overview.achievementRarity", {
                        percent: rarityPercent,
                      })}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
