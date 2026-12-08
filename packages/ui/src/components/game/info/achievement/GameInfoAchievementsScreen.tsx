import {
  CenteredErrorMessage,
  CenteredLoading,
  GameAchievementExtendedGroup,
  GameAchievementsListItem,
  GameInfoAchievementPlatformPanel,
  GameInfoAchievementProgressPanel,
  GameInfoTabLayout,
  GamePillTabs,
  GameStorePill,
  useGameAchievementsV2,
  useOwnUserConnections,
  useUserId,
} from "#@/components";
import {
  AchievementFilter,
  filterAchievementsForDisplay,
  getAchievementConnectionType,
  getAchievementGroupProgress,
  getAchievementStoreLabel,
} from "#@/components/game/achievement/util/achievementStore";
import { cn, getServerStoredIcon } from "#@/util";
import { Button, Image } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

export interface GameInfoAchievementsScreenProps {
  gameId: number;
}

/**
 * Store logo of a pill. The active pill paints the logo with its own text
 * colour (the theme's filled-text token) so it stays readable on the brand
 * fill in every theme; the inactive pill keeps the coloured brand logo.
 */
function StorePillLogo({
  iconName,
  active,
}: {
  iconName: string;
  active: boolean;
}) {
  const src = getServerStoredIcon(iconName);

  if (!active) {
    return <Image src={src} alt="" className="size-4 object-contain" />;
  }

  return (
    <span
      aria-hidden
      className="block size-4 bg-current"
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
 * Achievements tab of the game page: store pills with the "Todas / Obtidas /
 * Bloqueadas" filter, the selected store's progress card and its achievements,
 * plus the per-store progress panel on desktop.
 */
export function GameInfoAchievementsScreen({
  gameId,
}: GameInfoAchievementsScreenProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const achievementsQuery = useGameAchievementsV2(userId, gameId);
  const connectionsQuery = useOwnUserConnections({ enabled: !!userId });
  const [selectedSource, setSelectedSource] = useState<
    GameAchievementExtendedGroup["source"] | undefined
  >(undefined);
  const [filter, setFilter] = useState<AchievementFilter>("all");

  const groups = achievementsQuery.data ?? [];
  const connectedTypes = new Set(
    (connectionsQuery.data ?? []).map((connection) => connection.type),
  );

  /**
   * The viewer's progress on a store is known when they are signed in and
   * either linked the store or already have obtained achievements from it.
   */
  const isGroupLinked = (group: GameAchievementExtendedGroup) => {
    if (!userId) return false;
    if (group.achievements.some((achievement) => achievement.isObtained)) {
      return true;
    }

    const connectionType = getAchievementConnectionType(group.source);
    return connectionType != undefined && connectedTypes.has(connectionType);
  };

  const stores = groups.map((group) => ({
    group,
    label: getAchievementStoreLabel(group),
    progress: getAchievementGroupProgress(group.achievements),
    linked: isGroupLinked(group),
  }));

  const activeStore =
    stores.find((store) => store.group.source === selectedSource) ?? stores[0];
  const visibleAchievements =
    activeStore != undefined
      ? filterAchievementsForDisplay(activeStore.group.achievements, filter)
      : [];

  const filterOptions = [
    { value: "all", label: t("game.page.achievements.filters.all") },
    {
      value: "obtained",
      label: t("game.page.achievements.filters.obtained"),
    },
    { value: "locked", label: t("game.page.achievements.filters.locked") },
  ] satisfies { value: AchievementFilter; label: string }[];

  if (achievementsQuery.isLoading) {
    return <CenteredLoading />;
  }

  if (achievementsQuery.isError && achievementsQuery.data == undefined) {
    return (
      <div className="flex flex-col gap-3">
        <CenteredErrorMessage error={achievementsQuery.error} />
        <Button
          className="self-center"
          onClick={() => void achievementsQuery.refetch()}
        >
          {t("actions.retry")}
        </Button>
      </div>
    );
  }

  if (stores.length === 0 || activeStore == undefined) {
    return (
      <p className="py-6 text-center text-[13px] text-dimmed-2">
        {t("game.page.achievements.empty")}
      </p>
    );
  }

  return (
    <GameInfoTabLayout
      main={
        <div className="flex flex-col gap-3 lg:gap-4">
          {achievementsQuery.isError && (
            <p className="text-[12px] text-dimmed-2">
              {t("game.achievement.previousProgress")}
            </p>
          )}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label={t("game.page.achievements.storesLabel")}
              className={cn(
                "flex items-center gap-2 overflow-x-auto pb-1",
                "lg:flex-wrap lg:overflow-visible lg:pb-0",
                "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              )}
              data-slot="game-achievement-stores"
            >
              {stores.map((store) => {
                const active = store.group.source === activeStore.group.source;

                return (
                  <GameStorePill
                    key={store.group.source}
                    active={active}
                    label={store.label}
                    icon={
                      <StorePillLogo
                        iconName={store.group.iconName}
                        active={active}
                      />
                    }
                    onClick={() => setSelectedSource(store.group.source)}
                  />
                );
              })}
            </div>
            <div className="hidden shrink-0 lg:block">
              <GamePillTabs
                options={filterOptions}
                value={filter}
                onChange={setFilter}
                label={t("game.page.achievements.filters.label")}
                className="w-auto"
              />
            </div>
          </div>
          <GameInfoAchievementProgressPanel
            storeLabel={activeStore.label}
            progress={activeStore.progress}
            linked={activeStore.linked}
          />
          {visibleAchievements.length > 0 ? (
            <div
              className="grid grid-cols-1 gap-3 lg:grid-cols-2"
              data-slot="game-achievement-list"
            >
              {visibleAchievements.map((achievement) => (
                <GameAchievementsListItem
                  key={`${achievement.source}-${achievement.externalGameId}-${achievement.externalId}`}
                  achievement={achievement}
                />
              ))}
            </div>
          ) : (
            <p className="py-4 text-center text-[13px] text-dimmed-2">
              {t("game.page.achievements.filters.empty")}
            </p>
          )}
        </div>
      }
      side={
        <GameInfoAchievementPlatformPanel
          stores={stores.map(({ group, label, progress, linked }) => ({
            group,
            label,
            progress,
            linked,
          }))}
        />
      }
      sideClassName="hidden lg:block"
    />
  );
}
