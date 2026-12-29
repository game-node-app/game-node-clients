import { Button, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconArrowRight } from "@tabler/icons-react";
import type { DailyRankingRowDto } from "@repo/wrapper/server";
import { useDailyTodayResults } from "#@/components/daily/hooks/useDailyTodayResults";
import {
  formatDailyCount,
  formatDailyPoints,
} from "#@/components/daily/ranking/rankingFormat";
import { Link } from "#@/util/link";

interface Props {
  viewer: DailyRankingRowDto | null;
  /** The loaded rows, used to find who is right above or below the viewer. */
  rows: DailyRankingRowDto[];
  pointsToTop100: number | null;
}

/**
 * Where the signed-in viewer stands in the current list, the gap to the closest
 * player and a way to today's puzzles while any is left.
 */
const DailyRankingStanding = ({ viewer, rows, pointsToTop100 }: Props) => {
  const { t, i18n } = useTranslation();
  const language = i18n?.language ?? "en";
  const { entries } = useDailyTodayResults();
  const hasPending = entries.some(
    ({ result }) => !result || result.status === "in_progress",
  );
  const allDone = entries.length > 0 && !hasPending;

  const points = (value: number) =>
    t(value === 1 ? "daily.ranking.pointsOne" : "daily.ranking.points", {
      points: formatDailyPoints(value, language),
    });

  const gap = (() => {
    if (!viewer) return null;
    const index = rows.findIndex((row) => row.userId === viewer.userId);
    const above = index > 0 ? rows[index - 1] : undefined;
    const other = above ?? (index === 0 ? rows[1] : undefined);
    if (!other) {
      return pointsToTop100 == null
        ? null
        : t("daily.ranking.summary.gap", {
            points: formatDailyPoints(pointsToTop100, language),
          });
    }
    // Totals carry one decimal place; round away the subtraction's noise.
    const difference =
      Math.round(Math.abs(other.points - viewer.points) * 10) / 10;
    if (difference === 0) {
      return t("daily.ranking.standing.tied", { name: other.username });
    }
    return t(
      above
        ? "daily.ranking.standing.behind"
        : "daily.ranking.standing.ahead",
      { points: points(difference), name: other.username },
    );
  })();

  const detail = [
    gap,
    hasPending ? t("daily.ranking.standing.pending") : null,
    allDone ? t("daily.ranking.standing.done") : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className={
        "flex flex-wrap items-center gap-3 rounded-[14px] border border-solid border-line bg-paper-8 p-4"
      }
    >
      <div className={"flex min-w-[200px] flex-1 flex-col gap-0.5"}>
        <Text fz={16} fw={700} c="var(--gn-text)">
          {viewer
            ? t("daily.ranking.standing.title", {
                position: formatDailyCount(viewer.position, language),
                points: points(viewer.points),
              })
            : t("daily.ranking.standing.empty")}
        </Text>
        {detail && (
          <Text fz={13} c={"var(--gn-text-subtle)"}>
            {detail}
          </Text>
        )}
      </div>
      {hasPending && (
        <Button
          component={Link}
          href={"/daily"}
          radius={8}
          h={40}
          px={16}
          fz={14}
          className={"!text-on-brand"}
          rightSection={<IconArrowRight size={16} />}
        >
          {t("daily.ranking.standing.play")}
        </Button>
      )}
    </section>
  );
};

export { DailyRankingStanding };
