import type { TFunction } from "i18next";
import {
  ActivityResponseDto as Activity,
  CollectionEntry,
  type Profile,
} from "@repo/wrapper/server";
import { getAchievementText } from "#@/components/achievement/util/achievementDefinitionText";

/** Rows shown by the rail (Figma: four rows on both web and mobile). */
export const HOME_V5_ACTIVITY_ROWS_LIMIT = 4;
/** Row cap when the list fills the height left in the side column. */
export const HOME_V5_ACTIVITY_FILL_ROWS_LIMIT = 12;
/**
 * Activities fetched so collapsing consecutive events into one row still
 * leaves enough rows to fill the rail.
 */
export const HOME_V5_ACTIVITY_FETCH_LIMIT = 20;

export interface HomeV5ActivityRow {
  id: string;
  profileUserId: string;
  profile: Profile;
  username: string;
  type: Activity["type"];
  createdAt: string;
  /** Number of consecutive activities collapsed into this row. */
  count: number;
  gameId?: number;
  gameName?: string;
  gameHref?: string;
  reviewId?: string;
  collectionStatus?: CollectionEntry["status"];
  /** Sum of obtained achievements across the grouped activities. */
  achievementTotal: number;
  completedAllAchievements: boolean;
  obtainedPlatinumTrophy: boolean;
  unlockedAchievement?: {
    id: string;
    name: string | null;
    description: string | null;
  };
  unlockedTier?: number;
  followedUsername?: string;
}

function getActivityGameId(activity: Activity): number | undefined {
  return (
    activity.game?.id ??
    activity.collectionEntry?.gameId ??
    activity.review?.gameId ??
    activity.post?.gameId ??
    activity.obtainedGameAchievementActivity?.externalGame?.gameId ??
    undefined
  );
}

function getActivityGameName(activity: Activity): string | undefined {
  return activity.game?.name ?? undefined;
}

function getGroupKey(activity: Activity): string {
  const gameId = getActivityGameId(activity);
  return `${activity.profileUserId}|${activity.type}|${gameId ?? "none"}`;
}

interface ActivityAccumulator extends HomeV5ActivityRow {
  key: string;
}

function createAccumulator(
  activity: Activity,
  key: string,
): ActivityAccumulator {
  const gameId = getActivityGameId(activity);
  const gameName = getActivityGameName(activity);
  const reviewId = activity.review?.id;
  const gameHref =
    gameId != undefined
      ? reviewId
        ? `/game/${gameId}?reviewId=${reviewId}`
        : `/game/${gameId}`
      : undefined;
  const obtained = activity.obtainedGameAchievementActivity;
  const totalObtained = obtained?.totalObtained;
  const achievementTotal =
    activity.type === Activity.type.OBTAINED_GAME_ACHIEVEMENT
      ? typeof totalObtained === "number" && totalObtained > 0
        ? totalObtained
        : 1
      : 0;
  const definition = activity.obtainedAchievement?.definition;

  return {
    key,
    id: activity.id,
    profileUserId: activity.profileUserId,
    profile: activity.profile,
    username: activity.profile?.username ?? "",
    type: activity.type,
    createdAt: activity.createdAt,
    count: 1,
    gameId,
    gameName,
    gameHref,
    reviewId,
    collectionStatus: activity.collectionEntry?.status,
    achievementTotal,
    completedAllAchievements: obtained?.hasCompletedAllAchievements ?? false,
    obtainedPlatinumTrophy: obtained?.hasObtainedPlatinumTrophy ?? false,
    unlockedAchievement: definition
      ? {
          id: definition.id,
          name: definition.name ?? null,
          description: definition.description ?? null,
        }
      : undefined,
    unlockedTier: activity.obtainedAchievement?.tier,
    followedUsername: activity.userFollow?.followed?.username ?? undefined,
  };
}

function mergeInto(accumulator: ActivityAccumulator, activity: Activity) {
  accumulator.count += 1;

  if (activity.type === Activity.type.OBTAINED_GAME_ACHIEVEMENT) {
    const obtained = activity.obtainedGameAchievementActivity;
    const total = obtained?.totalObtained;
    accumulator.achievementTotal +=
      typeof total === "number" && total > 0 ? total : 1;
    accumulator.completedAllAchievements =
      accumulator.completedAllAchievements ||
      (obtained?.hasCompletedAllAchievements ?? false);
    accumulator.obtainedPlatinumTrophy =
      accumulator.obtainedPlatinumTrophy ||
      (obtained?.hasObtainedPlatinumTrophy ?? false);
  }
}

/**
 * Collapses consecutive activities by the same person, of the same type and
 * for the same game into one row, then caps the result to `limit` rows.
 */
export function groupHomeV5Activities(
  activities: readonly Activity[],
  limit: number = HOME_V5_ACTIVITY_ROWS_LIMIT,
): HomeV5ActivityRow[] {
  if (!Number.isFinite(limit) || limit <= 0) return [];

  const groups: ActivityAccumulator[] = [];

  for (const activity of activities) {
    const key = getGroupKey(activity);
    const last = groups[groups.length - 1];

    if (last && last.key === key) {
      mergeInto(last, activity);
      continue;
    }

    groups.push(createAccumulator(activity, key));
  }

  return groups.slice(0, Math.trunc(limit)).map(({ key: _key, ...row }) => row);
}

export type HomeV5ActivityTime =
  | { kind: "now" }
  | { kind: "minutes"; count: number }
  | { kind: "hours"; count: number }
  | { kind: "days"; count: number };

/** Short relative time of the rail ("18 min", "2 h", "3 d"). */
export function getHomeV5ActivityTime(
  value: string | null | undefined,
  now: Date = new Date(),
): HomeV5ActivityTime | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;

  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.max(0, diffMs) / 60000;
  if (minutes < 1) return { kind: "now" };
  if (minutes < 60) return { kind: "minutes", count: Math.floor(minutes) };

  const hours = minutes / 60;
  if (hours < 24) return { kind: "hours", count: Math.floor(hours) };

  return { kind: "days", count: Math.floor(hours / 24) };
}

/** Localized action phrase that follows the username ("finalizou Hades"). */
export function formatHomeV5ActivityAction(
  row: HomeV5ActivityRow,
  t: TFunction,
): string {
  const game = row.gameName;

  switch (row.type) {
    case Activity.type.COLLECTION_ENTRY: {
      if (row.count > 1) {
        return t("home.v5.rails.activity.actions.addedMany", {
          count: row.count,
        });
      }
      switch (row.collectionStatus) {
        case CollectionEntry.status.FINISHED:
          return game
            ? t("home.v5.rails.activity.actions.finished", { game })
            : t("home.v5.rails.activity.actions.finishedNoGame");
        case CollectionEntry.status.PLAYING:
        case CollectionEntry.status.ONGOING:
          return game
            ? t("home.v5.rails.activity.actions.started", { game })
            : t("home.v5.rails.activity.actions.startedNoGame");
        case CollectionEntry.status.DROPPED:
          return game
            ? t("home.v5.rails.activity.actions.dropped", { game })
            : t("home.v5.rails.activity.actions.droppedNoGame");
        default:
          return game
            ? t("home.v5.rails.activity.actions.added", { game })
            : t("home.v5.rails.activity.actions.addedNoGame");
      }
    }
    case Activity.type.REVIEW: {
      if (row.count > 1) {
        return t("home.v5.rails.activity.actions.reviewedMany", {
          count: row.count,
        });
      }
      return game
        ? t("home.v5.rails.activity.actions.reviewed", { game })
        : t("home.v5.rails.activity.actions.reviewedNoGame");
    }
    case Activity.type.POST: {
      if (row.count > 1) {
        return t("home.v5.rails.activity.actions.postedMany", {
          count: row.count,
        });
      }
      return game
        ? t("home.v5.rails.activity.actions.posted", { game })
        : t("home.v5.rails.activity.actions.postedNoGame");
    }
    case Activity.type.FOLLOW: {
      if (row.count > 1) {
        return t("home.v5.rails.activity.actions.followedMany", {
          count: row.count,
        });
      }
      return row.followedUsername
        ? t("home.v5.rails.activity.actions.followed", {
            username: row.followedUsername,
          })
        : t("home.v5.rails.activity.actions.followedNoTarget");
    }
    case Activity.type.ACHIEVEMENT_UNLOCKED: {
      if (row.count > 1) {
        return t("home.v5.rails.activity.actions.unlockedAchievements", {
          count: row.count,
        });
      }
      if (!row.unlockedAchievement) {
        return t("home.v5.rails.activity.actions.unlockedAchievementUnknown");
      }
      const name =
        getAchievementText(row.unlockedAchievement, t).name ??
        t("home.v5.rails.activity.actions.unlockedAchievementUnknown");
      return t("home.v5.rails.activity.actions.unlockedAchievement", {
        name,
        tier: row.unlockedTier ?? 0,
      });
    }
    case Activity.type.OBTAINED_GAME_ACHIEVEMENT: {
      if (row.completedAllAchievements && row.obtainedPlatinumTrophy) {
        return game
          ? t("home.v5.rails.activity.actions.obtainedAllAndPlatinum", { game })
          : t("home.v5.rails.activity.actions.obtainedAllAndPlatinumNoGame");
      }
      if (row.completedAllAchievements) {
        return game
          ? t("home.v5.rails.activity.actions.completedAllAchievements", {
              game,
            })
          : t("home.v5.rails.activity.actions.completedAllAchievementsNoGame");
      }
      if (row.obtainedPlatinumTrophy) {
        return game
          ? t("home.v5.rails.activity.actions.obtainedPlatinum", { game })
          : t("home.v5.rails.activity.actions.obtainedPlatinumNoGame");
      }
      return game
        ? t("home.v5.rails.activity.actions.obtainedAchievements", {
            count: row.achievementTotal,
            game,
          })
        : t("home.v5.rails.activity.actions.obtainedAchievementsNoGame", {
            count: row.achievementTotal,
          });
    }
    default:
      return t("activity.items.unknown");
  }
}
