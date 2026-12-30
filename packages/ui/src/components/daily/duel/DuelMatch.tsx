import { useEffect, useState } from "react";
import { Button, Paper, Portal, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconFlag, IconSnowflake } from "@tabler/icons-react";
import type { WordSearchDuelDto } from "@repo/wrapper/server";
import { DuelCardArt } from "#@/components/daily/duel/DuelCardFace";
import { DuelHand } from "#@/components/daily/duel/DuelHand";
import {
  DuelScoreboard,
  SoundToggle,
} from "#@/components/daily/duel/DuelScoreboard";
import { DuelSpotlight } from "#@/components/daily/duel/DuelSpotlight";
import { useDuelFeedback } from "#@/components/daily/duel/useDuelFeedback";
import type { useWordSearchDuel } from "#@/components/daily/duel/useWordSearchDuel";
import { formatDailyTime } from "#@/components/daily/util/wordSearchTime";
import { DailyWordSearchGrid } from "#@/components/daily/word-search/DailyWordSearchGrid";
import { DailyWordSearchWords } from "#@/components/daily/word-search/DailyWordSearchWords";
import { cn } from "#@/util/cn";
import classes from "./duel.module.css";

/** Where each fogged quarter sits, inside the board's padding. */
const QUADRANTS = [
  "left-2 top-2",
  "right-2 top-2",
  "bottom-2 left-2",
  "bottom-2 right-2",
];

/** The server rejects a line under this many cells. */
const MIN_WORD_CELLS = 4;

/** The board, both players and the hand, while the clock runs. */
const DuelMatch = ({
  duel,
  userId,
  now,
  opponentName,
  play,
}: {
  duel: WordSearchDuelDto;
  userId: string;
  now: number;
  opponentName: string;
  play: ReturnType<typeof useWordSearchDuel>;
}) => {
  const { t } = useTranslation();
  const [leaving, setLeaving] = useState(false);
  // An unconfirmed tap should not stay armed for the rest of the match.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), 4000);
    return () => clearTimeout(timer);
  }, [leaving]);
  const feedback = useDuelFeedback(duel);
  // The fan of tall cards only fits beside the board on a tall, wide screen.
  const roomy = useMediaQuery("(min-width: 62em) and (min-height: 700px)");

  // The match fills the page: what is behind it should not scroll.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
    const { style } = document.documentElement;
    const before = style.overflow;
    style.overflow = "hidden";
    return () => {
      style.overflow = before;
    };
  }, []);
  const effect = duel.effect;
  const from = effect ? Date.parse(effect.from) : 0;
  const until = effect ? Date.parse(effect.until) : 0;
  // An antidote may end an effect before it starts.
  const incoming = !!effect && now < from && from < until;
  const running = !!effect && now >= from && now < until;
  const active = running ? effect.card : undefined;
  const frozen = active === "freeze";
  // Seconds left of the wait a wrong line costs.
  const penalty = duel.penaltyUntil
    ? Math.max(0, Math.ceil((Date.parse(duel.penaltyUntil) - now) / 1000))
    : 0;
  const spun = active === "spin";
  const secondsLeft = (time: number) => Math.ceil((time - now) / 1000);
  const clock = Math.max(0, secondsLeft(Date.parse(duel.endsAt!)));

  return (
    <Portal>
      {/* Beside the menu and under the header, both still in reach. */}
      {/*
        Beside the menu and under the header, both still in reach. The console
        look also keeps a bar at the foot of small screens.
      */}
      <div
        className={
          "fixed bottom-0 left-[var(--app-shell-navbar-offset,0px)] right-0 top-[var(--app-shell-header-offset,0px)] z-[80] overflow-y-auto bg-body px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-[calc(var(--ion-safe-area-top,0px)+4px)] text-foreground md:px-4 md:pb-4 max-md:[html[data-experience=console]_&]:bottom-[calc(88px+env(safe-area-inset-bottom))]"
        }
      >
        {/* The floor keeps a phone on its side playable, by scrolling. */}
        <div
          className={
            "mx-auto flex h-full min-h-[500px] w-full max-w-[1040px] flex-col gap-2 md:gap-3"
          }
        >
          <Paper
            withBorder
            radius={14}
            className={"shrink-0 !bg-paper-7 p-2 md:px-4"}
          >
            <DuelScoreboard
              compact
              total={duel.words.length}
              you={{
                userId,
                name: t("daily.duel.you"),
                found: duel.words.filter((word) => word.done).length,
                shielded: duel.shielded || duel.mirrored,
                note: duel.shielded
                  ? t("daily.duel.shielded")
                  : duel.mirrored && t("daily.duel.mirrorUp"),
              }}
              opponent={{
                userId: duel.opponent!.userId,
                name: opponentName,
                found: duel.opponent!.found,
                note: feedback.attack ? (
                  <span
                    className={
                      "inline-flex items-center gap-1 rounded-full bg-brand-tint px-2 font-bold text-foreground motion-safe:animate-pulse"
                    }
                  >
                    <DuelCardArt card={feedback.attack} className={"h-4 w-6"} />
                    {t(`daily.duel.cards.${feedback.attack}.name`)}
                  </span>
                ) : (
                  t("daily.duel.opponentCards", { count: duel.opponent!.cards })
                ),
              }}
            >
              <Text
                fz={20}
                fw={900}
                lh={1.2}
                className={cn(
                  "tabular-nums",
                  clock <= 30 &&
                    "text-status-danger-text motion-safe:animate-pulse",
                )}
              >
                {formatDailyTime(clock)}
              </Text>
              <Text fz={11} c={"dimmed"} className={"max-w-24 truncate"}>
                {duel.theme ?? t("daily.wordSearch.mixed")}
              </Text>
              <div className={"flex items-center gap-1"}>
                <SoundToggle />
                <Button
                  size={"compact-sm"}
                  color={"red"}
                  variant={leaving ? "filled" : "light"}
                  leftSection={<IconFlag size={14} />}
                  loading={play.isMoving && leaving}
                  onClick={() => (leaving ? play.leave() : setLeaving(true))}
                >
                  {t(leaving ? "daily.duel.confirmShort" : "daily.duel.leave")}
                </Button>
              </div>
            </DuelScoreboard>
          </Paper>

          {(play.failureCount > 0 || play.isError) && (
            <Text
              role={"alert"}
              fz={13}
              fw={700}
              ta={"center"}
              className={"shrink-0 rounded-lg bg-paper-4 px-3 py-2"}
            >
              {t("daily.duel.reconnecting")}
            </Text>
          )}

          {leaving && (
            <Text
              role={"status"}
              fz={13}
              ta={"center"}
              className={"shrink-0 rounded-lg bg-brand-tint px-3 py-2"}
            >
              {t("daily.duel.leaveHint")}
            </Text>
          )}

          {duel.opponent!.forfeitAt && (
            <Text
              role={"alert"}
              fz={14}
              fw={700}
              ta={"center"}
              className={"shrink-0 rounded-lg bg-brand-tint px-3 py-2"}
            >
              {t("daily.duel.opponentAway", {
                name: opponentName,
                seconds: Math.max(
                  0,
                  secondsLeft(Date.parse(duel.opponent!.forfeitAt)),
                ),
              })}
            </Text>
          )}

          <div
            className={
              "flex min-h-0 flex-1 flex-col gap-2 md:grid md:grid-cols-[minmax(0,1fr)_300px] md:grid-rows-[auto_minmax(0,1fr)] md:gap-x-5"
            }
          >
            <div className={"shrink-0 md:col-start-2 md:row-start-1"}>
              <DailyWordSearchWords
                compact
                className={cn(
                  "grid-cols-3 gap-1.5 md:grid-cols-2",
                  active === "blank" && "motion-safe:animate-pulse",
                )}
                words={duel.words.map((word, index) => ({
                  key: index,
                  name: word.name,
                  coverUrl: word.coverUrl,
                  hint: word.hint,
                  length: word.length,
                  done: word.done,
                }))}
              />
            </div>

            {/* The board takes whatever is left, as a square that fits both ways. */}
            <div
              className={
                "relative flex min-h-0 flex-1 items-start justify-center [container-type:size] md:col-start-1 md:row-span-2 md:row-start-1"
              }
            >
              <div
                className={cn(
                  "relative w-[min(100cqw,calc(100cqh-36px))]",
                  incoming && classes.shake,
                  (frozen || penalty > 0) && "pointer-events-none",
                )}
                aria-disabled={frozen || penalty > 0 || undefined}
              >
                <DailyWordSearchGrid
                  animateShuffle
                  rows={duel.rows}
                  paths={duel.words.flatMap((word) =>
                    word.cells ? [word.cells] : [],
                  )}
                  onSelect={(cells) => {
                    if (cells.length >= MIN_WORD_CELLS) play.select(cells);
                  }}
                  flipped={spun}
                  marks={duel.words.flatMap((word) =>
                    word.start === undefined ? [] : [word.start],
                  )}
                  overlay={
                    active === "fog" && (
                      <span
                        aria-hidden
                        className={cn(
                          "absolute size-[54%]",
                          classes.fog,
                          QUADRANTS[effect!.quadrant ?? 0],
                        )}
                      />
                    )
                  }
                />
                {frozen && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-0 bottom-0 top-9 flex flex-col items-center justify-center gap-1 rounded-xl text-foreground",
                      classes.ice,
                    )}
                  >
                    <IconSnowflake size={96} />
                    <span className={"text-5xl font-black tabular-nums"}>
                      {secondsLeft(until)}
                    </span>
                  </span>
                )}
                {/* Over the instructions line, so a warning moves nothing. */}
                <div
                  role={"status"}
                  className={"pointer-events-none absolute inset-x-0 top-0"}
                >
                  {effect && (incoming || running) && (
                    <Text
                      fz={13}
                      fw={700}
                      ta={"center"}
                      className={"rounded-full bg-brand-tint px-3 py-1"}
                    >
                      {incoming
                        ? t("daily.duel.incoming", {
                            card: t(`daily.duel.cards.${effect.card}.name`),
                          })
                        : t(`daily.duel.cards.${effect.card}.received`)}
                      {running && ` · ${secondsLeft(until)}s`}
                    </Text>
                  )}
                  {penalty > 0 && !(incoming || running) && (
                    <Text
                      fz={13}
                      fw={700}
                      ta={"center"}
                      className={"bg-body py-1"}
                    >
                      {t("daily.duel.wrongLine", { seconds: penalty })}
                    </Text>
                  )}
                </div>
              </div>
            </div>

            <div
              className={
                "flex shrink-0 justify-center md:col-start-2 md:row-start-2 md:self-start"
              }
            >
              <DuelHand
                compact={!roomy}
                hand={duel.hand}
                cooldown={Math.max(
                  0,
                  duel.cooldownUntil
                    ? secondsLeft(Date.parse(duel.cooldownUntil))
                    : 0,
                )}
                onUse={(card) =>
                  play.usePower(card, (next) => {
                    // A mirrored attack is announced by the effect itself.
                    if (!next.effect?.reflected) feedback.used(card);
                  })
                }
                onDiscard={play.discard}
              />
            </div>
          </div>
        </div>
      </div>
      {feedback.play && (
        <DuelSpotlight play={feedback.play} opponentName={opponentName} />
      )}
    </Portal>
  );
};

export { DuelMatch };
