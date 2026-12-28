import { type ReactNode, useEffect, useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Paper,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import {
  IconArrowLeft,
  IconInfinity,
  IconRefresh,
  IconTrophyFilled,
} from "@tabler/icons-react";
import {
  formatDailyTime,
  WORD_SEARCH_DIFFICULTIES,
  WORD_SEARCH_LEVELS,
  type WordSearchDifficulty,
} from "#@/components/daily/util/wordSearchTime";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { DailyWordSearchGrid } from "#@/components/daily/word-search/DailyWordSearchGrid";
import {
  createUnlimitedBoard,
  type UnlimitedBoard,
} from "#@/components/daily/word-search/wordSearchUnlimited";
import { DailyWordSearchWords } from "#@/components/daily/word-search/DailyWordSearchWords";
import { useGames } from "#@/components/game/hooks/useGames";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

const BEST_TIMES_KEY = "gn-word-search-unlimited-best";

interface Game extends UnlimitedBoard {
  id: number;
  difficulty: WordSearchDifficulty;
  startedAt: number;
  finishedAt?: number;
  /** Cell path by word name. */
  found: Record<string, number[]>;
  /** Set on finishing, when it beat this difficulty's best time. */
  record?: boolean;
}

const newGame = (difficulty: WordSearchDifficulty): Game => ({
  ...createUnlimitedBoard(difficulty),
  id: Math.random(),
  difficulty,
  startedAt: Date.now(),
  found: {},
});

const Elapsed = ({ from, to }: { from: number; to?: number }) => {
  const [now, setNow] = useState(from);
  useEffect(() => {
    if (to != undefined) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [from, to]);

  return <>{formatDailyTime(Math.max(0, ((to ?? now) - from) / 1000))}</>;
};

const Stat = ({ label, children }: { label: string; children: ReactNode }) => (
  <div
    className={"flex min-w-0 flex-col items-center rounded-md bg-paper-8 py-2"}
  >
    <span className={"text-xl font-bold leading-tight tabular-nums"}>
      {children}
    </span>
    <span className={"text-[11px] uppercase tracking-wider text-muted"}>
      {label}
    </span>
  </div>
);

/** A word search to pass the time: a new board whenever asked, nothing scored. */
const DailyWordSearchUnlimitedView = () => {
  const { t } = useTranslation();
  const [game, setGame] = useState<Game>();
  const [solved, setSolved] = useState(0);
  const [bestTimes, setBestTimes] = useLocalStorage<
    Partial<Record<WordSearchDifficulty, number>>
  >({ key: BEST_TIMES_KEY, defaultValue: {} });
  const covers = useGames({
    gameIds: game?.words.map((word) => word.gameId),
    relations: { cover: true },
  });
  // Drawn after mounting: a random board can't match a server render.
  useEffect(() => setGame(newGame("medium")), []);

  if (!game) {
    return (
      <Stack className={"mx-auto mb-8 w-full max-w-[640px] items-center"}>
        <Skeleton h={48} />
        <Skeleton h={420} radius={14} />
      </Stack>
    );
  }

  const count = Object.keys(game.found).length;
  const won = count === game.words.length;

  const select = (cells: number[]) => {
    const letters = game.rows.join("");
    const text = cells.map((cell) => letters[cell]).join("");
    const reversed = [...text].reverse().join("");
    const word = game.words.find(
      (item) =>
        !game.found[item.name] &&
        (item.letters === text || item.letters === reversed),
    );
    if (!word) return;
    const found = { ...game.found, [word.name]: cells };
    if (count + 1 < game.words.length) return setGame({ ...game, found });

    const finishedAt = Date.now();
    const seconds = (finishedAt - game.startedAt) / 1000;
    const previous = bestTimes[game.difficulty];
    const record = previous === undefined || seconds < previous;
    if (record) setBestTimes({ ...bestTimes, [game.difficulty]: seconds });
    setSolved((value) => value + 1);
    setGame({ ...game, found, finishedAt, record });
  };

  const best = bestTimes[game.difficulty];
  const restart = () => setGame(newGame(game.difficulty));

  return (
    <Stack
      className={
        "mx-auto mb-8 w-full max-w-[960px] items-center gap-4 pt-2 sm:pt-4"
      }
    >
      {/* Phone: title, status, board, words. From md: the board beside one column. */}
      <div
        className={
          "grid w-full grid-cols-1 justify-center gap-3 md:grid-cols-[minmax(0,max(360px,min(580px,calc(100dvh-280px))))_320px] md:grid-rows-[auto_auto_1fr] md:gap-x-6"
        }
      >
        <div className={"flex items-center gap-3 md:col-span-2 md:pb-1"}>
          <ActionIcon
            component={Link}
            href={"/daily"}
            variant={"default"}
            size={44}
            radius={"md"}
            aria-label={t("daily.result.backToHub")}
          >
            <IconArrowLeft size={20} />
          </ActionIcon>
          <div className={"min-w-0"}>
            <Group className={"gap-2"}>
              <Title order={1} fz={{ base: 24, sm: 30 }} fw={800} lh={1.1}>
                {t("daily.modes.word-search.name")}
              </Title>
              <Badge
                variant={"light"}
                size={"lg"}
                leftSection={<IconInfinity size={14} />}
              >
                {t("daily.wordSearch.unlimited.badge")}
              </Badge>
            </Group>
            <Text fz={13} c={"dimmed"}>
              {t("daily.practice.word-search.description")}
            </Text>
          </div>
        </div>

        <Paper
          withBorder
          radius={14}
          className={
            "overflow-hidden !bg-paper-7 md:col-start-2 md:row-start-2"
          }
        >
          <div className={"flex items-center gap-3 bg-brand-tint pr-3"}>
            <DailyModeArt mode={"word-search"} className={"w-28 shrink-0"} />
            <div className={"min-w-0"}>
              <Text fz={11} tt={"uppercase"} lts={"0.15em"} c={"dimmed"}>
                {t("daily.wordSearch.unlimited.theme")}
              </Text>
              <Title order={2} fz={22} lh={1.15} className={"break-words"}>
                {game.theme}
              </Title>
            </div>
          </div>
          <Stack className={"gap-3 p-3"}>
            <Stack className={"gap-1"}>
              <SegmentedControl
                fullWidth
                aria-label={t("daily.wordSearch.difficulty.label")}
                value={game.difficulty}
                onChange={(value) =>
                  setGame(newGame(value as WordSearchDifficulty))
                }
                data={WORD_SEARCH_DIFFICULTIES.map((value) => ({
                  value,
                  label: t(`daily.wordSearch.difficulty.${value}.name`),
                }))}
              />
              <Text fz={12} c={"dimmed"} ta={"center"}>
                {t(`daily.wordSearch.difficulty.${game.difficulty}.rules`)}
              </Text>
            </Stack>
            <div className={"grid grid-cols-3 gap-2"}>
              <Stat label={t("daily.wordSearch.unlimited.time")}>
                <Elapsed
                  key={game.id}
                  from={game.startedAt}
                  to={game.finishedAt}
                />
              </Stat>
              <Stat label={t("daily.wordSearch.unlimited.found")}>
                <span aria-live={"polite"}>
                  {count}/{game.words.length}
                </span>
              </Stat>
              <Stat label={t("daily.wordSearch.unlimited.best")}>
                {best === undefined ? "–" : formatDailyTime(best)}
              </Stat>
            </div>
            <div aria-hidden className={"flex gap-1"}>
              {game.words.map((word, index) => (
                <span
                  key={word.name}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors",
                    index < count ? "bg-brand-5" : "bg-paper-4",
                  )}
                />
              ))}
            </div>
          </Stack>
        </Paper>

        <Paper
          withBorder
          radius={14}
          className={
            "relative mx-auto w-full max-w-[580px] self-start !bg-paper-7 p-2 sm:p-3 md:col-start-1 md:row-span-2 md:row-start-2"
          }
        >
          <DailyWordSearchGrid
            key={game.id}
            rows={game.rows}
            paths={Object.values(game.found)}
            onSelect={select}
          />
          {won && (
            <div
              role={"status"}
              className={
                "absolute inset-0 flex items-center justify-center p-4"
              }
            >
              <Paper
                withBorder
                shadow={"xl"}
                radius={14}
                className={
                  "w-full max-w-[300px] overflow-hidden !bg-paper-7 text-center"
                }
              >
                <DailyModeArt
                  mode={"word-search"}
                  className={"aspect-[3/1] sm:aspect-[2/1]"}
                />
                <Stack className={"items-center gap-1 p-4"}>
                  <Title order={2} fz={22}>
                    {t("daily.wordSearch.unlimited.winTitle")}
                  </Title>
                  <Text fz={36} fw={800} lh={1.1} className={"tabular-nums"}>
                    {formatDailyTime(
                      (game.finishedAt! - game.startedAt) / 1000,
                    )}
                  </Text>
                  {game.record ? (
                    <Text
                      fz={13}
                      fw={700}
                      className={"flex items-center gap-1.5 text-brand-5"}
                    >
                      <IconTrophyFilled size={14} aria-hidden />
                      {t("daily.wordSearch.unlimited.record")}
                    </Text>
                  ) : (
                    <Text fz={13} c={"dimmed"}>
                      {t("daily.wordSearch.unlimited.yourBest", {
                        time: formatDailyTime(best ?? 0),
                      })}
                    </Text>
                  )}
                  <Text fz={12} c={"dimmed"}>
                    {t("daily.wordSearch.unlimited.solved", { total: solved })}
                  </Text>
                  <Button
                    fullWidth
                    size={"md"}
                    className={"mt-2"}
                    leftSection={<IconRefresh size={16} />}
                    onClick={restart}
                  >
                    {t("daily.wordSearch.newBoard")}
                  </Button>
                </Stack>
              </Paper>
            </div>
          )}
        </Paper>

        <Stack className={"gap-3 md:col-start-2 md:row-start-3"}>
          <DailyWordSearchWords
            words={game.words.map((word, index) => {
              const { words, hidden } = WORD_SEARCH_LEVELS[game.difficulty];
              const done = !!game.found[word.name];
              return {
                key: word.name,
                name: done || index < words - hidden ? word.name : "",
                coverUrl:
                  getSafeSizedImageUrl(
                    covers.data?.find(({ id }) => id === word.gameId)?.cover
                      ?.url,
                    ImageSize.COVER_BIG,
                  ) ?? undefined,
                length: word.letters.length,
                done,
              };
            })}
          />
          {!won && (
            <Button
              fullWidth
              variant={"default"}
              leftSection={<IconRefresh size={16} />}
              onClick={restart}
            >
              {t("daily.wordSearch.newBoard")}
            </Button>
          )}
        </Stack>
      </div>
    </Stack>
  );
};

export { DailyWordSearchUnlimitedView };
