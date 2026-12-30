import { useEffect, useState } from "react";
import {
  Button,
  Paper,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconArrowRight, IconInfinity } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useDailyImportOnLogin } from "#@/components/daily/hooks/useDailyImportOnLogin";
import { useDailyTodayResults } from "#@/components/daily/hooks/useDailyTodayResults";
import { DailyRankingResultCard } from "#@/components/daily/ranking/DailyRankingResultCard";
import { DailyRankingSignInCard } from "#@/components/daily/ranking/DailyRankingSignInCard";
import { DailySharePanel } from "#@/components/daily/result/DailyResultPanel";
import { DailyStatsLine } from "#@/components/daily/result/DailyStatsLine";
import { DailyStatsPanel } from "#@/components/daily/result/DailyStatsPanel";
import {
  formatDailyTime,
  WORD_SEARCH_DIFFICULTIES,
  type WordSearchDifficulty,
} from "#@/components/daily/util/wordSearchTime";
import { DailyErrorState } from "#@/components/daily/view/DailyErrorState";
import { DailyHowToPlayModal } from "#@/components/daily/view/DailyHowToPlayModal";
import { DailyModeStepper } from "#@/components/daily/view/DailyModeStepper";
import { DailyPlayHeader } from "#@/components/daily/view/DailyPlayHeader";
import { DailyWordSearchWords } from "#@/components/daily/word-search/DailyWordSearchWords";
import { DailyWordSearchGrid } from "#@/components/daily/word-search/DailyWordSearchGrid";
import { DailyWordSearchIntro } from "#@/components/daily/word-search/DailyWordSearchIntro";
import { useDailyWordSearch } from "#@/components/daily/word-search/useDailyWordSearch";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

/** Counts up from the server's start instant until the last word is found. */
const Elapsed = ({
  from,
  seconds,
}: {
  from: string | null;
  seconds?: number;
}) => {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    if (!from || seconds != undefined) return;
    const tick = () => setNow(Date.now());
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [from, seconds]);

  const running = from && now ? Math.floor((now - Date.parse(from)) / 1000) : 0;
  return (
    <Text component={"span"} fz={20} fw={700} className={"tabular-nums"}>
      {formatDailyTime(seconds ?? running)}
    </Text>
  );
};

interface Props {
  /** Defaults to today's word search. */
  puzzleId?: number;
}

const DailyWordSearchView = ({ puzzleId }: Props) => {
  const { t } = useTranslation();
  const userId = useUserId();
  useDailyImportOnLogin();
  const { todayQuery, entries } = useDailyTodayResults();
  const [howToPlayOpened, howToPlay] = useDisclosure(false);
  const [picked, setPicked] = useState<WordSearchDifficulty>();
  const id =
    puzzleId ??
    todayQuery.data?.puzzles.find((puzzle) => puzzle.mode === "word-search")
      ?.id;
  const play = useDailyWordSearch(id, picked);
  const { data, done } = play;
  const difficulty = picked ?? data?.difficulty ?? "medium";
  const isToday = puzzleId == undefined;
  const missingPuzzle = isToday && todayQuery.isSuccess && !id;

  if (play.isError || missingPuzzle || (isToday && todayQuery.isError)) {
    return (
      <DailyErrorState
        onRetry={() =>
          todayQuery.isError || missingPuzzle
            ? todayQuery.refetch()
            : play.refetch()
        }
        retrying={todayQuery.isFetching || play.isFetching}
        backHref={"/daily"}
        backLabel={t("actions.goBack")}
      />
    );
  }
  if (!data) {
    return (
      <Stack className={"mx-auto mb-8 w-full max-w-[640px] items-center"}>
        <Skeleton h={48} />
        <Skeleton h={420} radius={14} />
      </Stack>
    );
  }

  const started = data.startedAt != null;
  const won = data.status === "won";
  const theme = data.theme ?? t("daily.wordSearch.mixed");
  const paths = data.words.flatMap((word) => (word.cells ? [word.cells] : []));
  const count = data.words.filter((word) => word.cells).length;
  const position = entries.findIndex(
    ({ puzzle }) => puzzle.mode === "word-search",
  );
  const next = [
    ...entries.slice(position + 1),
    ...entries.slice(0, position),
  ].find(({ result }) => !result || result.status === "in_progress");

  const nextLevel = WORD_SEARCH_DIFFICULTIES.find(
    (level) => level !== data.difficulty && done[level] == undefined,
  );

  return (
    <Stack
      className={
        "mx-auto mb-8 w-full max-w-[900px] items-center gap-6 pt-2 sm:pt-6"
      }
    >
      <DailyPlayHeader
        title={"GameNode Daily"}
        subtitle={t("daily.modes.word-search.name")}
        countdown={
          todayQuery.data && {
            endsAt: todayQuery.data.nextResetAt,
            label: t("daily.nextIn"),
          }
        }
        archiveHref={"/daily/word-search/archive"}
        onHowToPlay={howToPlay.open}
      />
      {isToday && <DailyModeStepper current={"word-search"} />}

      <Stack className={"w-full gap-5"}>
        <DailyStatsLine
          mode={"word-search"}
          number={data.number}
          community={data.community}
        />
        {isToday && !userId && (
          <DailyRankingSignInCard
            redirectTo={"/daily/word-search"}
            title={t("daily.ranking.guestWarning.title")}
            description={t("daily.ranking.guestWarning.description")}
            className={"shadow-none"}
          />
        )}
        {started && (
          <SegmentedControl
            className={"w-full max-w-[420px] self-center"}
            aria-label={t("daily.wordSearch.difficulty.label")}
            value={difficulty}
            onChange={(value) => setPicked(value as WordSearchDifficulty)}
            data={WORD_SEARCH_DIFFICULTIES.map((value) => ({
              value,
              label: `${t(`daily.wordSearch.difficulty.${value}.name`)}${
                done[value] == undefined
                  ? ""
                  : ` ✓ ${formatDailyTime(done[value])}`
              }`,
            }))}
          />
        )}
        {data.difficulty && (
          <Text fw={600} ta={"center"}>
            {t("daily.wordSearch.theme", { theme })}
          </Text>
        )}

        {!started ? (
          <DailyWordSearchIntro
            difficulty={difficulty}
            onDifficultyChange={setPicked}
            done={done}
            scored={isToday}
            starting={play.isStarting}
            onStart={() => play.start(difficulty)}
          />
        ) : (
          <div
            className={cn(
              "grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_260px] md:gap-6",
              // Still the other difficulty's board.
              play.isPlaceholderData && "pointer-events-none opacity-50",
            )}
          >
            {/* The board grows with the column but stays within the window. */}
            <div
              className={
                "mx-auto flex w-full max-w-[max(360px,calc(100dvh-260px))] flex-col gap-1"
              }
            >
              <div className={"flex items-center gap-3"}>
                <Elapsed
                  from={data.startedAt}
                  seconds={won ? data.attempts : undefined}
                />
                <div aria-hidden className={"flex flex-1 gap-1"}>
                  {data.words.map((word, index) => (
                    <span
                      key={word.gameId}
                      className={`h-1.5 flex-1 rounded-full ${index < count ? "bg-brand-5" : "bg-paper-4"}`}
                    />
                  ))}
                </div>
                <Text fz={13} fw={600} c={"dimmed"} aria-live={"polite"}>
                  {t("daily.wordSearch.found", {
                    found: count,
                    total: data.words.length,
                  })}
                </Text>
              </div>
              <DailyWordSearchGrid
                key={`${data.puzzleId}-${data.difficulty}`}
                rows={data.rows}
                paths={paths}
                onSelect={play.select}
              />
            </div>
            <DailyWordSearchWords
              className={"md:mt-11 md:grid-cols-1"}
              words={data.words.map((word) => ({
                key: word.gameId,
                name: word.name,
                coverUrl: word.coverUrl,
                length: word.length,
                done: !!word.cells,
              }))}
            />
          </div>
        )}

        {won ? (
          <>
            <Paper
              withBorder
              radius={14}
              p={"lg"}
              role={"status"}
              className={"!bg-paper-8 text-center"}
            >
              <Text fz={22} fw={700}>
                {t("daily.wordSearch.done", {
                  time: formatDailyTime(data.attempts),
                })}
              </Text>
            </Paper>
            {nextLevel && (
              <Button
                size={"lg"}
                fullWidth
                onClick={() => setPicked(nextLevel)}
              >
                {t("daily.wordSearch.playLevel", {
                  level: t(`daily.wordSearch.difficulty.${nextLevel}.name`),
                })}
              </Button>
            )}
            <DailySharePanel
              play={{
                mode: "word-search",
                number: data.number,
                maxAttempts: data.maxAttempts,
                attempts: data.attempts,
                status: data.status,
                detail:
                  data.difficulty &&
                  t(`daily.wordSearch.difficulty.${data.difficulty}.name`),
                feedback: [],
                hintAt: null,
                hints: { imageTokens: [], keywords: [] },
                hintAvailable: false,
              }}
            />
            <DailyStatsPanel
              mode={"word-search"}
              maxAttempts={data.maxAttempts}
              highlight={data.attempts}
            />
            <DailyRankingResultCard
              ranking={data.ranking}
              isArchive={!isToday}
            />
          </>
        ) : null}
        {isToday && won && (
          <Button
            component={Link}
            href={next ? `/daily/${next.puzzle.mode}` : "/daily"}
            size={"lg"}
            fz={14}
            fullWidth
            rightSection={<IconArrowRight size={16} />}
          >
            {next
              ? t("daily.result.nextMode", {
                  mode: t(`daily.modes.${next.puzzle.mode}.name`),
                })
              : t("daily.result.backToHub")}
          </Button>
        )}
        <Button
          component={Link}
          href={"/daily/word-search/practice"}
          variant={"subtle"}
          leftSection={<IconInfinity size={18} />}
          className={"self-center"}
        >
          {t("daily.wordSearch.playUnlimited")}
        </Button>
      </Stack>
      <DailyHowToPlayModal
        mode={"word-search"}
        opened={howToPlayOpened}
        onClose={howToPlay.close}
      />
    </Stack>
  );
};

export { DailyWordSearchView };
