import { ActivityResponseDto as Activity } from "@repo/wrapper/server";

/** Consecutive activities that tell one story ("adicionou 5 jogos"). */
export interface DiaryGroup {
  /** Id of the newest activity: likes and comments of the group go to it. */
  id: string;
  lead: Activity;
  activities: Activity[];
}

export interface DiaryDay {
  /** Local calendar day, `YYYY-MM-DD`; empty when the date is unknown. */
  key: string;
  date: Date | undefined;
  groups: DiaryGroup[];
}

export function getActivityGameId(activity: Activity): number | undefined {
  return (
    activity.game?.id ??
    activity.collectionEntry?.gameId ??
    activity.review?.gameId ??
    activity.post?.gameId ??
    activity.obtainedGameAchievementActivity?.externalGame?.gameId ??
    undefined
  );
}

/** `undefined` for activities that never merge: each has its own content. */
function getGroupKey(activity: Activity): string | undefined {
  const base = `${activity.profileUserId}|${activity.type}`;
  switch (activity.type) {
    case Activity.type.OBTAINED_GAME_ACHIEVEMENT: {
      const gameId = getActivityGameId(activity);
      return gameId == undefined ? undefined : `${base}|${gameId}`;
    }
    case Activity.type.COLLECTION_ENTRY:
    case Activity.type.ACHIEVEMENT_UNLOCKED:
    case Activity.type.FOLLOW:
      return base;
    default:
      return undefined;
  }
}

export function getDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseDate(value: string | null | undefined): Date | undefined {
  const date = value ? new Date(value) : undefined;
  return date && !Number.isNaN(date.getTime()) ? date : undefined;
}

/**
 * Splits the feed (already newest first) by day and merges consecutive
 * activities of the same person and kind inside each day.
 */
export function buildActivityDiary(
  activities: readonly Activity[],
): DiaryDay[] {
  const days: DiaryDay[] = [];
  let lastGroupKey: string | undefined;

  for (const activity of activities) {
    const date = parseDate(activity.createdAt);
    const dayKey = date ? getDayKey(date) : "";
    let day = days[days.length - 1];
    if (!day || day.key !== dayKey) {
      day = { key: dayKey, date, groups: [] };
      days.push(day);
      lastGroupKey = undefined;
    }

    const groupKey = getGroupKey(activity);
    if (groupKey != undefined && groupKey === lastGroupKey) {
      day.groups[day.groups.length - 1].activities.push(activity);
      continue;
    }
    day.groups.push({
      id: activity.id,
      lead: activity,
      activities: [activity],
    });
    lastGroupKey = groupKey;
  }

  return days;
}
