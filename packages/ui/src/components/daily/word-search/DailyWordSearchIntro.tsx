import {
  Button,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconPlayerPlayFilled } from "@tabler/icons-react";
import {
  formatDailyTime,
  WORD_SEARCH_DIFFICULTIES,
  WORD_SEARCH_LEVELS,
  WORD_SEARCH_TIME_BRACKETS,
  type WordSearchDifficulty,
} from "#@/components/daily/util/wordSearchTime";
import classes from "#@/components/daily/word-search/DailyWordSearchIntro.module.css";
import { cn } from "#@/util/cn";

/** A made-up board, so the preview can't spoil the day's puzzle. */
const DEMO_ROWS = ["KRTUSP", "GAMEHL", "VNBIRA", "XCOFTY", "ZHWDMQ", "SJLPEB"];
/** "GAME" across, "PLAY" down and "NODE" on the diagonal: first and last cell. */
const DEMO_WORDS = [
  [6, 9],
  [13, 34],
  [5, 23],
];
const DEMO_FOUND = new Set([6, 7, 8, 9, 13, 20, 27, 34, 5, 11, 17, 23]);

const center = (cell: number) => [(cell % 6) + 0.5, Math.floor(cell / 6) + 0.5];

/** Decorative: it traces three words over and over. */
const DemoBoard = ({ compact }: { compact?: boolean }) => (
  <div
    aria-hidden
    className={cn(
      "relative w-full shrink-0 select-none rounded-xl bg-paper-8 p-2",
      !compact && "max-w-[180px] sm:max-w-[260px]",
    )}
  >
    <svg viewBox="0 0 6 6" className={"absolute inset-2 overflow-visible"}>
      {DEMO_WORDS.map(([from, to], index) => {
        const [x1, y1] = center(from);
        const [x2, y2] = center(to);
        return (
          <line
            key={from}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            pathLength={1}
            strokeWidth={0.78}
            strokeLinecap={"round"}
            strokeOpacity={0.45}
            className={cn("stroke-brand-5", classes.stroke)}
            style={{ animationDelay: `${index * 0.9}s` }}
          />
        );
      })}
    </svg>
    <div className={"relative grid grid-cols-6"}>
      {[...DEMO_ROWS.join("")].map((letter, cell) => (
        <span
          key={cell}
          className={cn(
            "flex aspect-square items-center justify-center font-bold",
            compact ? "text-[11px]" : "text-base sm:text-lg",
            DEMO_FOUND.has(cell) ? "text-foreground" : "text-muted",
          )}
        >
          {letter}
        </span>
      ))}
    </div>
  </div>
);

interface Props {
  difficulty: WordSearchDifficulty;
  onDifficultyChange: (difficulty: WordSearchDifficulty) => void;
  /** Archive puzzles don't score, so they don't advertise points. */
  scored: boolean;
  starting: boolean;
  onStart: () => void;
  /** Difficulties already finished on this puzzle. */
  done?: Partial<Record<WordSearchDifficulty, number>>;
}

/** What is at stake before the clock starts. */
const DailyWordSearchIntro = ({
  difficulty,
  onDifficultyChange,
  scored,
  starting,
  onStart,
  done,
}: Props) => {
  const { t } = useTranslation();
  const { words, size, penalty } = WORD_SEARCH_LEVELS[difficulty];
  // Six points for the fastest tier, one for anything past the last ceiling.
  const tiers = [...WORD_SEARCH_TIME_BRACKETS, undefined].map(
    (seconds, index) => ({
      seconds,
      points: Math.max(
        1,
        WORD_SEARCH_TIME_BRACKETS.length + 1 - index - penalty,
      ),
    }),
  );
  const slowest = formatDailyTime(WORD_SEARCH_TIME_BRACKETS.at(-1)!);

  return (
    <Paper withBorder radius={14} className={"!bg-paper-7 p-4 sm:p-6"}>
      <div className={"flex flex-col items-center gap-4 md:flex-row md:gap-8"}>
        <DemoBoard />
        <Stack className={"w-full min-w-0 flex-1 gap-4"}>
          <Stack className={"gap-1 text-center md:text-left"}>
            <Title order={2} fz={{ base: 24, sm: 28 }} lh={1.15}>
              {t("daily.wordSearch.introTitle", { count: words })}
            </Title>
            <Text fz={14} c={"dimmed"}>
              {t("daily.wordSearch.introDescription")}
            </Text>
          </Stack>

          <Stack className={"gap-1.5"}>
            <SegmentedControl
              fullWidth
              aria-label={t("daily.wordSearch.difficulty.label")}
              value={difficulty}
              onChange={(value) =>
                onDifficultyChange(value as WordSearchDifficulty)
              }
              data={WORD_SEARCH_DIFFICULTIES.map((value) => ({
                value,
                label: `${t(`daily.wordSearch.difficulty.${value}.name`)}${done?.[value] != undefined ? " ✓" : ""}`,
              }))}
            />
            <Text fz={13} c={"dimmed"} ta={"center"}>
              {size}x{size} ·{" "}
              {t(`daily.wordSearch.difficulty.${difficulty}.rules`)}
            </Text>
          </Stack>

          {scored && (
            <Stack className={"gap-1.5"}>
              <Text fz={13} fw={600}>
                {t("daily.wordSearch.tiersTitle")}
              </Text>
              <Text fz={12} c={"dimmed"}>
                {t("daily.wordSearch.levelsAdd")}
              </Text>
              <ol className={"m-0 grid list-none grid-cols-6 gap-1 p-0"}>
                {tiers.map(({ seconds, points }, index) => (
                  <li
                    key={seconds ?? "slower"}
                    className={cn(
                      "flex flex-col items-center rounded-md py-1.5",
                      index === 0 ? "bg-brand-tint" : "bg-paper-8",
                    )}
                  >
                    <span className={"text-lg font-bold leading-tight"}>
                      {points}
                    </span>
                    <span className={"text-[11px] tabular-nums text-muted"}>
                      {seconds ? `≤${formatDailyTime(seconds)}` : `>${slowest}`}
                    </span>
                  </li>
                ))}
              </ol>
            </Stack>
          )}

          <Stack className={"gap-2"}>
            <Button
              size={"lg"}
              fullWidth
              loading={starting}
              leftSection={<IconPlayerPlayFilled size={16} />}
              onClick={onStart}
            >
              {t("daily.wordSearch.start")}
            </Button>
            <Text fz={13} c={"dimmed"} ta={"center"}>
              {t("daily.wordSearch.startHint")}
            </Text>
          </Stack>
        </Stack>
      </div>
    </Paper>
  );
};

export { DailyWordSearchIntro, DemoBoard };
