import { useEffect, useState } from "react";
import { Button, Group, Image, Paper, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { DailyDuelDto, DailyPlayStateDto } from "@repo/wrapper/server";
import { IconCheck, IconFlag, IconX } from "@tabler/icons-react";
import {
  DuelScoreboard,
  SoundToggle,
} from "#@/components/daily/duel/DuelScoreboard";
import { playDuelSound } from "#@/components/daily/duel/duelSounds";
import type { useGameDuel } from "#@/components/daily/duel/useGameDuel";
import type { DailyBoardState } from "#@/components/daily/util/dailyBoardState";
import { formatDailyTime } from "#@/components/daily/util/wordSearchTime";
import { DailyPlayBoard } from "#@/components/daily/view/DailyPlayBoard";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { cn } from "#@/util/cn";

/** The answer of a game just left behind, without stopping the race. */
const PreviousGame = ({ round }: { round: DailyPlayStateDto }) => {
  const { t } = useTranslation();
  const won = round.status === "won";
  const Icon = won ? IconCheck : IconX;

  return (
    <Paper withBorder radius={14} className={"!bg-paper-7 p-3"} role={"status"}>
      <Group wrap={"nowrap"} className={"gap-3"}>
        <Image
          src={
            getSizedImageUrl(
              round.answer?.coverUrl ?? undefined,
              ImageSize.COVER_SMALL,
            ) ?? "/img/game_placeholder.jpeg"
          }
          alt={""}
          w={36}
          h={48}
          radius={4}
          className={"shrink-0"}
        />
        <Stack className={"min-w-0 flex-1 gap-0"}>
          <Text fz={12} c={"dimmed"}>
            {t("daily.duel.games.previous")}
          </Text>
          <Text fz={14} fw={700} truncate>
            {round.answer?.name}
          </Text>
        </Stack>
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 text-[13px] font-bold",
            won ? "text-brand-5" : "text-muted",
          )}
        >
          <Icon size={16} aria-hidden />
          {t(won ? "daily.duel.games.solved" : "daily.duel.games.missed")}
        </span>
      </Group>
    </Paper>
  );
};

/** Both players, the clock and the game the viewer is on. */
const GameDuelMatch = ({
  duel,
  userId,
  now,
  opponentName,
  play,
}: {
  duel: DailyDuelDto;
  userId: string;
  now: number;
  opponentName: string;
  play: ReturnType<typeof useGameDuel>;
}) => {
  const { t } = useTranslation();
  const [leaving, setLeaving] = useState(false);
  // An unconfirmed tap should not stay armed for the rest of the match.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), 4000);
    return () => clearTimeout(timer);
  }, [leaving]);

  const index = duel.rounds.findIndex(
    (round) => round.status === "in_progress",
  );
  const current = index === -1 ? undefined : duel.rounds[index];
  const previous = duel.rounds.filter(
    (round) => round.status !== "in_progress",
  );
  const solved = previous.filter((round) => round.status === "won").length;
  const opponent = duel.opponent!;

  useEffect(() => {
    if (solved > 0) playDuelSound("found");
  }, [solved]);

  const progress = (finished: number) =>
    finished < duel.total
      ? t("daily.duel.games.round", {
          number: finished + 1,
          total: duel.total,
        })
      : t("daily.duel.games.done");
  const secondsLeft = Math.max(
    0,
    Math.ceil((Date.parse(duel.endsAt!) - now) / 1000),
  );
  const awayIn = opponent.forfeitAt
    ? Math.max(0, Math.ceil((Date.parse(opponent.forfeitAt) - now) / 1000))
    : null;

  return (
    <Stack className={"gap-4"}>
      <Paper withBorder radius={14} className={"!bg-paper-7 p-3 sm:p-4"}>
        <DuelScoreboard
          compact
          total={duel.total}
          you={{
            userId,
            name: t("daily.duel.you"),
            found: solved,
            note: progress(previous.length),
          }}
          opponent={{
            userId: opponent.userId,
            name: opponentName,
            found: opponent.results.filter((status) => status === "won").length,
            note: progress(opponent.results.length),
          }}
        >
          <Text
            fz={22}
            fw={900}
            lh={1}
            className={"tabular-nums"}
            role={"timer"}
          >
            {formatDailyTime(secondsLeft)}
          </Text>
          <Group wrap={"nowrap"} className={"gap-1"}>
            <SoundToggle />
            <Button
              size={"compact-xs"}
              variant={leaving ? "filled" : "subtle"}
              color={leaving ? "red" : "gray"}
              leftSection={<IconFlag size={12} />}
              onClick={() => (leaving ? play.leave() : setLeaving(true))}
            >
              {leaving ? t("daily.duel.confirmShort") : t("daily.duel.leave")}
            </Button>
          </Group>
        </DuelScoreboard>
        {leaving && (
          <Text fz={12} c={"dimmed"} ta={"center"}>
            {t("daily.duel.leaveHint")}
          </Text>
        )}
      </Paper>

      {awayIn !== null && (
        <Text fz={13} ta={"center"} className={"text-status-danger-text"}>
          {t("daily.duel.opponentAway", {
            name: opponentName,
            seconds: awayIn,
          })}
        </Text>
      )}
      {play.isError && (
        <Text fz={13} ta={"center"} className={"text-status-danger-text"}>
          {t("daily.duel.reconnecting")}
        </Text>
      )}

      {previous.length > 0 && (
        <PreviousGame round={previous[previous.length - 1]} />
      )}
      <div
        className={cn(
          "mx-auto w-full",
          duel.mode !== "specs" && "max-w-[640px]",
        )}
      >
        {current ? (
          <DailyPlayBoard
            // A new game starts with fresh hint images.
            key={`${duel.id}.${index}`}
            play={current as DailyBoardState}
            onGuess={(gameId) => play.guess({ round: index, gameId })}
            onSkip={() => play.guess({ round: index, gameId: null })}
            onUseHint={() => play.guess({ round: index, hint: true })}
            submitting={play.isMoving}
          />
        ) : (
          <Text ta={"center"} c={"dimmed"}>
            {t("daily.duel.games.waitingOpponent", { name: opponentName })}
          </Text>
        )}
      </div>
    </Stack>
  );
};

export { GameDuelMatch };
