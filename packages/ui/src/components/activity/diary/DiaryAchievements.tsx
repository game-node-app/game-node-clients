import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { GameAchievementHoverIcon } from "#@/components/game/achievement/icon/GameAchievementHoverIcon";
import { getObtainedGameAchievementActivityOptions } from "#@/components/game/achievement/hooks/useObtainedGameAchievementActivity";
import { useIntersection } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { useQueries } from "@tanstack/react-query";
import {
  ActivityResponseDto as Activity,
  GameAchievementWithObtainedInfo,
} from "@repo/wrapper/server";
import { useState } from "react";

/** Two rows of icons plus the "+N" tile, on wide and narrow cards. */
const VISIBLE_ACHIEVEMENTS = 17;
const VISIBLE_ACHIEVEMENTS_MOBILE = 9;
/** Detail requests per entry; more than this never fit in the preview. */
const DETAILED_ACTIVITIES = 8;

function getEmbeddedDetails(
  activity: Activity,
): GameAchievementWithObtainedInfo[] | undefined {
  const items: unknown[] | undefined =
    activity.obtainedGameAchievementActivity?.obtainedGameAchievements;
  const first = items?.[0];
  if (!first || typeof first !== "object" || !("iconUrl" in first)) {
    return undefined;
  }
  return items as GameAchievementWithObtainedInfo[];
}

export function getObtainedTotal(activities: readonly Activity[]): number {
  return activities.reduce(
    (total, activity) =>
      total +
      (activity.obtainedGameAchievementActivity?.totalObtained || 1),
    0,
  );
}

/**
 * Achievement icons of an entry (name and description on hover or tap). The feed only embeds a
 * summary, so the details are read once the entry is near the viewport.
 */
export function DiaryAchievements({
  activities,
}: {
  activities: readonly Activity[];
}) {
  const { t } = useTranslation();
  const { ref, entry } = useIntersection({ rootMargin: "200px" });
  const [seen, setSeen] = useState(false);
  const onMobile = useOnMobile();

  // Latch during render: scrolling away must not drop the loaded details.
  if (entry?.isIntersecting && !seen) setSeen(true);

  const detailed = activities.slice(0, DETAILED_ACTIVITIES);
  const queries = useQueries({
    queries: detailed.map((activity) => ({
      ...getObtainedGameAchievementActivityOptions(
        activity.obtainedGameAchievementActivityId,
      ),
      enabled:
        seen &&
        !!activity.obtainedGameAchievementActivityId &&
        !getEmbeddedDetails(activity),
    })),
  });

  const achievements = detailed.flatMap(
    (activity, index) =>
      getEmbeddedDetails(activity) ??
      queries[index]?.data?.obtainedGameAchievements ??
      [],
  );
  const visible = achievements.slice(
    0,
    onMobile ? VISIBLE_ACHIEVEMENTS_MOBILE : VISIBLE_ACHIEVEMENTS,
  );
  const hidden = getObtainedTotal(activities) - visible.length;

  return (
    <div ref={ref} className={"flex min-h-10 flex-wrap items-center gap-1.5"}>
      {visible.map((achievement) => (
        <GameAchievementHoverIcon
          key={achievement.externalId}
          achievement={achievement}
          className={"h-10 w-10 shrink-0 rounded-sm"}
          w={40}
          h={40}
        />
      ))}
      {visible.length > 0 && hidden > 0 && (
        <span
          title={t("activity.diary.moreAchievements", { count: hidden })}
          className={
            "grid h-10 min-w-10 place-items-center rounded-sm bg-paper-3 px-1.5 text-xs font-semibold text-muted"
          }
        >
          +{hidden}
        </span>
      )}
    </div>
  );
}
