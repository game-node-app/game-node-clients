import { ActionIcon, Paper, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DailyPuzzleDto } from "@repo/wrapper/server";
import { IconCalendar } from "@tabler/icons-react";
import {
  DAILY_DIFFICULTY_COLORS,
  DAILY_MODE_DIFFICULTY,
} from "#@/components/daily/util/dailyModes";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { dailyStatusColor, dailyTextColor } from "#@/components/daily/view/dailyStatusColor";
import { formatDailyTime, isWordSearchMode } from "#@/components/daily/util/wordSearchTime";
import { Link } from "#@/util/link";

interface Props {
  puzzle: DailyPuzzleDto;
  result?: { status: string; attempts: number };
}

/** A compact row on small screens, one of five tiles from `lg` up. */
const DailyModeCard = ({ puzzle, result }: Props) => {
  const { t } = useTranslation();
  const difficulty = DAILY_MODE_DIFFICULTY[puzzle.mode];
  const name = t(`daily.modes.${puzzle.mode}.name`);
  const statusColor = dailyStatusColor(result);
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
        "relative flex min-h-[112px] min-w-0 flex-col justify-center overflow-hidden transition-colors hover:!border-line-strong lg:min-h-[330px] lg:justify-end"
      }
      style={
        statusColor ? { borderColor: `var(--mantine-color-${statusColor}-filled)` } : undefined
      }
    >
      {/* The art is the card: beside the text on small screens, above it on desktop. */}
      <DailyModeArt
        mode={puzzle.mode}
        crop
        className={"!absolute inset-0"}
        artClassName={
          "!absolute right-0 top-0 !w-[52%] p-1.5 lg:left-0 lg:top-4 lg:!h-[150px] lg:!w-full lg:px-3 lg:py-0"
        }
      />
      <ActionIcon
        component={Link}
        href={`/daily/${puzzle.mode}/archive`}
        variant={"default"}
        size={30}
        radius={8}
        className={"!absolute right-2 top-2 z-10"}
        aria-label={t("daily.archive.title", { mode: name })}
      >
        <IconCalendar size={15} />
      </ActionIcon>
      <div
        className={
          "relative flex w-[55%] min-w-0 flex-1 flex-col justify-center gap-0.5 bg-gradient-to-r from-brand-tint from-75% to-transparent p-3.5 lg:w-full lg:flex-none lg:bg-gradient-to-t lg:from-brand-tint lg:from-70% lg:to-transparent lg:pt-6 lg:text-center"
        }
      >
        {/* Stretched over the card, so all of it opens the puzzle and the archive button stays separate. */}
        <Link
          href={`/daily/${puzzle.mode}`}
          className={
            "text-[18px] font-extrabold leading-tight text-inherit no-underline after:absolute after:inset-0 after:content-['']"
          }
        >
          {name}
        </Link>
        <Text fz={12} fw={700} c={dailyTextColor(DAILY_DIFFICULTY_COLORS[difficulty])}>
          {t(`daily.difficulty.${difficulty}`)}
        </Text>
        <Text fz={12} lh={1.3} fw={500} c={statusColor ? dailyTextColor(statusColor) : "var(--gn-text-subtle)"}>
          {status}
        </Text>
        <span
          aria-hidden
          className={
            "mt-2 hidden h-9 items-center justify-center rounded-md bg-brand-5 text-sm font-bold text-on-brand lg:flex"
          }
        >
          {t(
            !result
              ? "daily.hub.play"
              : result.status === "in_progress"
                ? "daily.hub.continue"
                : "daily.seeResult",
          )}
        </span>
      </div>
    </Paper>
  );
};

export { DailyModeCard };
