import { getAchievementIconUrl } from "#@/components/game/achievement/util/getAchievementIconUrl";
import { useTranslation } from "@repo/locales";
import type { GameAchievementWithObtainedInfo } from "@repo/wrapper/server";
import { IconChevronRight } from "@tabler/icons-react";
import { Skeleton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  useGameAchievementsV2,
  type GameAchievementExtendedGroup,
} from "#@/components/game/achievement/hooks/useGameAchievementsV2";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { Modal } from "#@/util";
import { CollectionEntryAchievementTracker } from "../CollectionEntryAchievementTracker";
import { EntryAchievementRow } from "../primitives";

export interface CollectionEntryAchievementsCardProps {
  userId: string;
  gameId: number;
  ownerName?: string;
  isOwner: boolean;
}

export interface CollectionEntryAchievementProgress {
  obtainedCount: number;
  totalCount: number;
  percentage: number;
  recent: GameAchievementWithObtainedInfo[];
}

/**
 * Progress of the game's achievements from the source where the owner has the
 * most obtained achievements. Sources list the same game separately (Steam,
 * PSN, Xbox); summing them would double the denominator, so one primary group
 * answers the card and the mobile summary tile.
 */
export function getCollectionEntryAchievementProgress(
  groups: GameAchievementExtendedGroup[] | undefined,
): CollectionEntryAchievementProgress {
  const validGroups = (groups ?? []).filter(
    (group) => group.achievements.length > 0,
  );

  const primaryGroup = [...validGroups].sort((a, b) => {
    const aObtained = a.achievements.filter(
      (achievement) => achievement.isObtained,
    ).length;
    const bObtained = b.achievements.filter(
      (achievement) => achievement.isObtained,
    ).length;
    if (aObtained !== bObtained) return bObtained - aObtained;
    return b.achievements.length - a.achievements.length;
  })[0];

  if (!primaryGroup) {
    return { obtainedCount: 0, totalCount: 0, percentage: 0, recent: [] };
  }

  const obtained = primaryGroup.achievements.filter(
    (achievement) => achievement.isObtained,
  );
  const recent = [...obtained]
    .sort((a, b) => {
      const aTime = a.obtainedAt ? new Date(a.obtainedAt).getTime() : 0;
      const bTime = b.obtainedAt ? new Date(b.obtainedAt).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, 3);
  const totalCount = primaryGroup.achievements.length;
  const obtainedCount = obtained.length;

  return {
    obtainedCount,
    totalCount,
    percentage:
      totalCount > 0 ? Math.round((obtainedCount / totalCount) * 100) : 0,
    recent,
  };
}

/**
 * W7′/W8′ "Conquistas" sidebar card: progress bar, the three most recent
 * achievements and the full tracker in a modal. Owners see their own numbers;
 * visitors see the library owner's (`Conquistas de Ana`).
 */
export function CollectionEntryAchievementsCard({
  userId,
  gameId,
  ownerName,
  isOwner,
}: CollectionEntryAchievementsCardProps) {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const achievementsQuery = useGameAchievementsV2(userId, gameId);
  const [opened, utils] = useDisclosure(false);

  const progress = getCollectionEntryAchievementProgress(
    achievementsQuery.data,
  );
  const title = isOwner
    ? t("library.entryPage.achievements.title")
    : t("library.entryPage.achievements.ownerTitle", {
        username: ownerName ?? "",
      });
  const hasAchievements = progress.totalCount > 0 && progress.obtainedCount > 0;

  return (
    <section
      className="flex w-full flex-col gap-4 rounded-[16px] border border-nav-border bg-nav-surface p-5"
      data-slot="entry-achievements-card"
    >
      <div className="flex w-full items-center gap-2">
        <p className="min-w-0 truncate text-[16px] font-semibold text-nav-text">
          {title}
        </p>
        <span className="min-w-px flex-1" aria-hidden />
        {progress.totalCount > 0 ? (
          <p className="shrink-0 whitespace-nowrap text-[13px] font-medium tabular-nums text-nav-muted">
            {t("library.entryPage.achievements.progress", {
              obtained: progress.obtainedCount,
              total: progress.totalCount,
            })}
          </p>
        ) : null}
      </div>

      {achievementsQuery.isLoading ? (
        <div className="flex w-full flex-col gap-3">
          <Skeleton height={6} radius="sm" />
          <Skeleton height={36} radius="sm" />
          <Skeleton height={36} radius="sm" />
        </div>
      ) : hasAchievements ? (
        <>
          <div className="flex w-full items-center gap-2.5">
            <div
              className="h-[6px] min-w-px flex-1 overflow-hidden rounded-[3px] bg-nav-raised"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percentage}
            >
              <div
                className="h-full rounded-[3px] bg-brand"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
            <p className="shrink-0 text-[12px] font-medium tabular-nums text-nav-text">
              {progress.percentage}%
            </p>
          </div>

          <div className="flex w-full flex-col gap-3">
            {progress.recent.map((achievement) => (
              <EntryAchievementRow
                key={`${achievement.source}-${achievement.externalId}`}
                name={achievement.name}
                obtainedAt={achievement.obtainedAt}
                iconUrl={getAchievementIconUrl(achievement.iconUrl)}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={utils.open}
            className="inline-flex w-fit items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {t("library.entryPage.achievements.viewAll")}
            <IconChevronRight size={14} aria-hidden />
          </button>
        </>
      ) : (
        <p className="text-[13px] text-nav-muted">
          {t("library.entryPage.achievements.empty")}
        </p>
      )}

      <Modal
        opened={opened}
        onClose={utils.close}
        title={title}
        size="xl"
        fullScreen={onMobile}
      >
        <CollectionEntryAchievementTracker
          userId={userId}
          gameId={gameId}
          withTitle={false}
        />
      </Modal>
    </section>
  );
}
