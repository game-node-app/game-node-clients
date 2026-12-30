import { type ReactNode, useEffect } from "react";
import { Button, Paper, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { WordSearchDuelDto } from "@repo/wrapper/server";
import { DuelHistory } from "#@/components/daily/duel/DuelHistory";
import { DuelScoreboard } from "#@/components/daily/duel/DuelScoreboard";
import { playDuelSound } from "#@/components/daily/duel/duelSounds";
import { DailyWordSearchWords } from "#@/components/daily/word-search/DailyWordSearchWords";
import { cn } from "#@/util/cn";
import { useRouter } from "#@/util/link";
import classes from "./duel.module.css";

/** How the match ended: who won, by how much and what was on the board. */
const DuelResult = ({
  duel,
  userId,
  opponentName,
  again,
}: {
  duel: WordSearchDuelDto;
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
  const found = duel.words.filter((word) => word.done).length;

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
            total={duel.words.length}
            you={{
              userId,
              name: t("daily.duel.you"),
              found,
              winner: outcome === "won",
            }}
            opponent={{
              userId: duel.opponent!.userId,
              name: opponentName,
              found: duel.opponent!.found,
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
        <Text fw={700}>
          {t("daily.duel.yourWords", { found, total: duel.words.length })}
        </Text>
        <DailyWordSearchWords
          className={"sm:grid-cols-3"}
          dimMissed
          words={duel.words.map((word, index) => ({
            key: index,
            name: word.name,
            coverUrl: word.coverUrl,
            length: word.length,
            done: word.done,
          }))}
        />
      </Stack>
      <DuelHistory />
    </Stack>
  );
};

export { DuelResult };
