import { type ReactNode, useEffect } from "react";
import { Button, Paper, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { DailyDuelDto } from "@repo/wrapper/server";
import { DuelScoreboard } from "#@/components/daily/duel/DuelScoreboard";
import { playDuelSound } from "#@/components/daily/duel/duelSounds";
import { GameDuelHistory } from "#@/components/daily/duel/GameDuelHistory";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { cn } from "#@/util/cn";
import { Link, useRouter } from "#@/util/link";
import classes from "./duel.module.css";

/** How the match ended: who won, by how much and which games it was. */
const GameDuelResult = ({
  duel,
  userId,
  opponentName,
  again,
}: {
  duel: DailyDuelDto;
  userId: string;
  opponentName: string;
  again: ReactNode;
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const outcome = !duel.winnerId
    ? "draw"
    : duel.winnerId === userId
      ? "won"
      : "lost";
  const solved = duel.rounds.filter((round) => round.status === "won").length;

  useEffect(() => {
    if (outcome !== "draw") playDuelSound(outcome);
  }, [outcome]);

  return (
    <Stack className={"gap-4"}>
      <Paper
        withBorder
        radius={14}
        className={cn(
          "!bg-paper-7 p-4 sm:p-6",
          outcome === "won" && "!border-brand-5",
        )}
      >
        <Stack className={"gap-5"}>
          <Stack className={"items-center gap-1 text-center"}>
            <Title
              order={2}
              fz={{ base: 34, sm: 44 }}
              lh={1.05}
              className={cn(
                classes.pop,
                outcome === "won" && "text-brand-5",
                outcome === "lost" && "text-status-danger-text",
              )}
            >
              {t(`daily.duel.result.${outcome}`)}
            </Title>
            <Text c={"dimmed"} fz={14}>
              {t(`daily.duel.reason.${duel.reason!}`)}
            </Text>
          </Stack>
          <DuelScoreboard
            total={duel.total}
            you={{
              userId,
              name: t("daily.duel.you"),
              found: solved,
              winner: outcome === "won",
            }}
            opponent={{
              userId: duel.opponent!.userId,
              name: opponentName,
              found: duel.opponent!.results.filter((status) => status === "won")
                .length,
              winner: outcome === "lost",
            }}
          >
            <span aria-hidden className={"pt-3 text-xl font-black text-muted"}>
              VS
            </span>
          </DuelScoreboard>
          <div className={"mx-auto flex w-full max-w-[360px] flex-col gap-2"}>
            {again}
            <Button
              variant={"default"}
              fullWidth
              onClick={() => void router.push("/daily")}
            >
              {t("daily.duel.backToDaily")}
            </Button>
          </div>
        </Stack>
      </Paper>
      <Stack className={"gap-2"}>
        <Text fw={700}>{t("daily.duel.games.answers")}</Text>
        <ul className={"m-0 flex list-none flex-col gap-2 p-0"}>
          {duel.rounds.map((round, index) => (
            <li key={index}>
              <Link
                href={`/game/${round.answer?.id}`}
                className={
                  "flex items-center gap-3 rounded-lg bg-paper-8 p-2.5 text-foreground no-underline hover:bg-paper-6 focus-visible:outline-2 focus-visible:outline-focus"
                }
              >
                <img
                  src={
                    getSizedImageUrl(
                      round.answer?.coverUrl ?? undefined,
                      ImageSize.COVER_SMALL,
                    ) ?? "/img/game_placeholder.jpeg"
                  }
                  alt={""}
                  className={"h-12 w-9 shrink-0 rounded-sm object-cover"}
                />
                <span className={"min-w-0 flex-1 truncate text-sm font-bold"}>
                  {round.answer?.name}
                </span>
                <span
                  className={cn(
                    "shrink-0 text-xs",
                    round.status === "won" ? "text-brand-5" : "text-muted",
                  )}
                >
                  {t(
                    round.status === "won"
                      ? "daily.duel.games.solved"
                      : round.status === "lost"
                        ? "daily.duel.games.missed"
                        : "daily.duel.games.unreached",
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Stack>
      <GameDuelHistory />
    </Stack>
  );
};

export { GameDuelResult };
