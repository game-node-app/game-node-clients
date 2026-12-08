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
  const aRarity = a.achievement.steamDetails?.globalPercentage ?? Infinity;
  const bRarity = b.achievement.steamDetails?.globalPercentage ?? Infinity;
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
 * "Conquistas" block (signed-in viewers): the preferred store's progress plus
 * the viewer's rarest obtained achievements.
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

  const preferredGroup = groups?.at(0);
  if (!preferredGroup) return null;

  const total = preferredGroup.achievements.length;
  if (total === 0) return null;

  const obtained = preferredGroup.achievements.filter(
    (achievement) => achievement.isObtained,
  ).length;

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
        contentClassName="gap-3"
      >
        <div className="flex items-center gap-2">
          {preferredGroup.iconName ? (
            <Image
              src={getServerStoredIcon(preferredGroup.iconName)}
              alt={
                preferredGroup.sourceName ??
                preferredGroup.sourceAbbreviatedName
              }
              className="size-4 object-contain lg:size-[18px]"
            />
          ) : null}
          <span className="text-[13px] font-medium text-foreground">
            {preferredGroup.sourceName ?? preferredGroup.sourceAbbreviatedName}
          </span>
          <div className="flex-1" />
          <span className="text-[13px] font-semibold text-foreground">
            {t("game.achievement.totalCount", {
              totalObtained: obtained,
              total,
            })}
          </span>
        </div>
        <GameProgressBar
          value={total > 0 ? (obtained / total) * 100 : 0}
          height={6}
          label={t("game.achievement.totalCount", {
            totalObtained: obtained,
            total,
          })}
        />
      </GamePanel>

      {obtainedWithSource.length > 0 && (
        <div
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          data-slot="overview-achievement-cards"
        >
          {obtainedWithSource.map(({ achievement, sourceName }, index) => {
            const rarity = achievement.steamDetails?.globalPercentage;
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
                  src={achievement.iconUrl}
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
