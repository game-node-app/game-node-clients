import { ActionIcon, Badge, Paper, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DailyPuzzleDto } from "@repo/wrapper/server";
import { IconArrowRight, IconCalendar } from "@tabler/icons-react";
import {
  DAILY_DIFFICULTY_COLORS,
  DAILY_MODE_DIFFICULTY,
} from "#@/components/daily/util/dailyModes";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { dailyStatusColor } from "#@/components/daily/view/dailyStatusColor";
import { formatDailyTime, isWordSearchMode } from "#@/components/daily/util/wordSearchTime";
import { Link } from "#@/util/link";

interface Props {
  puzzle: DailyPuzzleDto;
  result?: { status: string; attempts: number };
}

/** A tile on phones, a card with the description from `sm` up. */
const DailyModeCard = ({ puzzle, result }: Props) => {
  const { t } = useTranslation();
  const difficulty = DAILY_MODE_DIFFICULTY[puzzle.mode];
  const name = t(`daily.modes.${puzzle.mode}.name`);
  const statusColor = dailyStatusColor(result);
  const finished = result && result.status !== "in_progress";
  const timed = isWordSearchMode(puzzle.mode);
  const status = !result
    ? timed
      ? t("daily.hub.levels")
      : t("daily.hub.attempts", { max: puzzle.maxAttempts })
    : result.status === "won"
      ? timed
        ? t("daily.hub.wonTime", { time: formatDailyTime(result.attempts) })
        : t("daily.hub.won", { attempts: result.attempts })
      : result.status === "lost"
        ? t("daily.hub.lost")
        : t(timed ? "daily.hub.wordsFound" : "daily.hub.inProgress", {
            attempts: result.attempts,
            max: puzzle.maxAttempts,
          });

  return (
    <Paper
      withBorder
      radius={14}
      className={
        "relative flex min-w-0 flex-col overflow-hidden !bg-paper-8 transition-colors hover:!border-line-strong"
      }
      style={
        statusColor
          ? { borderColor: `var(--mantine-color-${statusColor}-filled)` }
          : undefined
      }
    >
      <DailyModeArt mode={puzzle.mode} className={"h-28 sm:h-36"} />
      <ActionIcon
        component={Link}
        href={`/daily/${puzzle.mode}/archive`}
        variant={"default"}
        size={32}
        radius={8}
        className={"!absolute right-2 top-2 z-10"}
        aria-label={t("daily.archive.title", { mode: name })}
      >
        <IconCalendar size={15} />
      </ActionIcon>
      <div className={"flex flex-1 flex-col gap-1.5 p-3 sm:p-4"}>
        <div className={"flex flex-wrap items-center gap-x-2 gap-y-1"}>
          {/* Stretched over the card, so all of it opens the puzzle and the archive button stays separate. */}
          <Link
            href={`/daily/${puzzle.mode}`}
            className={
              "text-base sm:text-lg leading-tight font-bold text-inherit no-underline after:absolute after:inset-0 after:content-['']"
            }
          >
            {name}
          </Link>
          <Badge
            variant={"light"}
            color={DAILY_DIFFICULTY_COLORS[difficulty]}
            radius={"sm"}
            size={"sm"}
          >
            {t(`daily.difficulty.${difficulty}`)}
          </Badge>
        </div>
        <Text fz={13} lh={1.35} c={"dimmed"} visibleFrom={"sm"}>
          {t(`daily.modes.${puzzle.mode}.description`)}
        </Text>
        <div className={"mt-auto flex items-end justify-between gap-2 pt-1"}>
          <Text fz={12} lh={1.3} fw={500} c={statusColor ?? "dimmed"}>
            {status}
          </Text>
          {!finished && (
            <span
              aria-hidden
              className={
                "hidden shrink-0 items-center gap-1 text-sm font-semibold text-brand-5 sm:flex"
              }
            >
              {t(result ? "daily.hub.continue" : "daily.hub.play")}
              <IconArrowRight size={16} />
            </span>
          )}
        </div>
      </div>
    </Paper>
  );
};

export { DailyModeCard };
