import { Button, Paper, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DailyPuzzleDto } from "@repo/wrapper/server";
import { IconFlame, IconPlayerPlayFilled } from "@tabler/icons-react";
import { DailyCountdown } from "#@/components/daily/view/DailyCountdown";
import { dailyStatusColor } from "#@/components/daily/view/dailyStatusColor";
import { Link } from "#@/util/link";

interface Props {
  entries: {
    puzzle: DailyPuzzleDto;
    result?: { status: string; attempts: number };
  }[];
  nextResetAt: string;
  streak: number;
}

/** Today at a glance: progress ring, streak and the next puzzle to play. */
const DailyTodayHero = ({ entries, nextResetAt, streak }: Props) => {
  const { t } = useTranslation();
  const finished = entries.filter(
    ({ result }) => result && result.status !== "in_progress",
  ).length;
  // A started puzzle comes before the untouched ones.
  const next =
    entries.find(({ result }) => result?.status === "in_progress") ??
    entries.find(({ result }) => !result);
  // The ring is measured in percent of its length, one arc per puzzle.
  const step = 100 / (entries.length || 1);

  return (
    <Paper
      withBorder
      radius={14}
      className={
        "flex flex-col gap-4 !bg-paper-7 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
      }
    >
      <div className={"flex min-w-0 flex-1 items-center gap-4"}>
        <div className={"relative h-20 w-20 shrink-0"}>
          <svg
            aria-hidden
            viewBox="0 0 80 80"
            fill="none"
            className={"h-full w-full -rotate-90"}
          >
            {entries.map(({ puzzle, result }, index) => {
              const color = dailyStatusColor(result);
              return (
                <circle
                  key={puzzle.id}
                  cx="40"
                  cy="40"
                  r="35"
                  strokeWidth="7"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={`${step - 6} ${100 - step + 6}`}
                  strokeDashoffset={-(index * step + 3)}
                  stroke={
                    color
                      ? `var(--mantine-color-${color}-filled)`
                      : "var(--mantine-color-default-border)"
                  }
                />
              );
            })}
          </svg>
          <span
            className={
              "absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums"
            }
          >
            {finished}/{entries.length}
          </span>
        </div>
        <div className={"flex min-w-0 flex-col items-start gap-1.5"}>
          <Title order={2} fz={{ base: 22, sm: 24 }} lh={1.2}>
            {t("daily.dailyNumber", { number: entries[0]?.puzzle.number })}
          </Title>
          <DailyCountdown nextResetAt={nextResetAt} />
          {streak > 0 && (
            <div className={"flex items-center gap-1.5"}>
              <IconFlame size={16} className={"shrink-0 text-brand-5"} />
              <Text fz={13} fw={500} c={"dimmed"}>
                {t(streak === 1 ? "daily.hub.streakOne" : "daily.hub.streak", {
                  count: streak,
                  finished,
                  total: entries.length,
                })}
              </Text>
            </div>
          )}
        </div>
      </div>
      {next ? (
        <Button
          component={Link}
          href={`/daily/${next.puzzle.mode}`}
          size={"md"}
          radius={10}
          className={"shrink-0"}
          leftSection={<IconPlayerPlayFilled size={16} />}
        >
          {t(next.result ? "daily.hub.continueMode" : "daily.hub.playMode", {
            mode: t(`daily.modes.${next.puzzle.mode}.name`),
          })}
        </Button>
      ) : (
        <Text fz={14} fw={600}>
          {t("daily.hub.allDone")}
        </Text>
      )}
    </Paper>
  );
};

export { DailyTodayHero };
