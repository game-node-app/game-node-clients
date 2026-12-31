import { useEffect } from "react";
import { Paper, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useCountdownSeconds } from "#@/components/daily/duel/DuelClock";
import { playDuelSound } from "#@/components/daily/duel/duelSounds";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import classes from "./duel.module.css";

const DuelPanel = ({ children }: { children: React.ReactNode }) => (
  <Paper withBorder radius={14} className={"!bg-paper-7 p-4 sm:p-6"}>
    <Stack className={"items-center gap-3 text-center"}>{children}</Stack>
  </Paper>
);

/** Both players face off while the board is about to open. */
const DuelCountdown = ({
  startsAt,
  clockOffset,
  onElapsed,
  userId,
  opponentId,
  opponentName,
  rules,
}: {
  startsAt: string;
  clockOffset: number;
  onElapsed?: () => void;
  userId: string;
  opponentId: string;
  opponentName: string;
  /** How this duel is won, read while waiting. */
  rules: string;
}) => {
  const { t } = useTranslation();
  const seconds = Math.max(
    useCountdownSeconds(startsAt, clockOffset, onElapsed),
    1,
  );

  useEffect(() => {
    playDuelSound(seconds > 1 ? "tick" : "go");
  }, [seconds]);

  return (
    <DuelPanel>
      <Text fw={600}>{t("daily.duel.starting")}</Text>
      <div className={"flex items-center gap-6 py-4"}>
        <UserAvatar userId={userId} size={72} radius={"xl"} />
        <Title
          // A new element each second, so the number lands again.
          key={seconds}
          order={2}
          fz={96}
          lh={1}
          w={80}
          className={`text-brand-5 ${classes.pop}`}
          aria-live={"assertive"}
        >
          {seconds}
        </Title>
        <UserAvatar
          userId={opponentId}
          size={72}
          radius={"xl"}
          name={opponentName}
        />
      </div>
      <Text fz={13} c={"dimmed"}>
        {rules}
      </Text>
    </DuelPanel>
  );
};

export { DuelPanel, DuelCountdown };
