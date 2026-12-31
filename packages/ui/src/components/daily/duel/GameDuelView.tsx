import { useState } from "react";
import {
  Button,
  Group,
  Paper,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconSwords } from "@tabler/icons-react";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import {
  DuelPanel,
  DuelCountdown,
} from "#@/components/daily/duel/DuelCountdown";
import { DuelLobby } from "#@/components/daily/duel/DuelLobby";
import { GameDuelHistory } from "#@/components/daily/duel/GameDuelHistory";
import { GameDuelMatch } from "#@/components/daily/duel/GameDuelMatch";
import { GameDuelResult } from "#@/components/daily/duel/GameDuelResult";
import {
  GAME_DUEL_MODES,
  GAME_DUEL_RULES,
  type GameDuelMode,
  gameDuelPath,
  useCreateGameDuel,
  useGameDuel,
} from "#@/components/daily/duel/useGameDuel";
import { useLeaveWarning } from "#@/components/daily/duel/useLeaveWarning";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { useHooks } from "#@/context";
import { useRouter } from "#@/util/link";

const isMode = (value: unknown): value is GameDuelMode =>
  GAME_DUEL_MODES.includes(value as GameDuelMode);

/** Pick a mode and invite a friend, signing in first if needed. */
const Invite = ({ initialMode }: { initialMode?: string }) => {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<GameDuelMode>();
  // The address may only be read after the first render.
  const mode = picked ?? (isMode(initialMode) ? initialMode : "cover");
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const router = useRouter();
  const create = useCreateGameDuel((id) => void router.push(gameDuelPath(id)));

  return (
    <Stack className={"w-full gap-3"}>
      <Stack className={"gap-1"}>
        <SegmentedControl
          fullWidth
          aria-label={t("daily.duel.games.mode")}
          value={mode}
          onChange={(value) => setPicked(value as GameDuelMode)}
          data={GAME_DUEL_MODES.map((item) => ({
            value: item,
            label: t(`daily.modes.${item}.name`),
          }))}
          classNames={{ label: "whitespace-normal text-xs sm:text-sm" }}
        />
        <Text fz={12} c={"dimmed"} ta={"center"}>
          {t("daily.duel.games.setup", GAME_DUEL_RULES[mode])}
        </Text>
      </Stack>
      <Button
        size={"lg"}
        fullWidth
        loading={create.isPending}
        leftSection={<IconSwords size={18} />}
        onClick={() => (userId ? create.mutate(mode) : void redirectToAuth())}
      >
        {t("daily.duel.create")}
      </Button>
    </Stack>
  );
};

const Banner = () => (
  <DailyModeArt mode={"duel"} className={"aspect-[4/1] w-full rounded-lg"} />
);

/** A duel over the Daily's guessing modes: invite, confirmation, match and result. */
const GameDuelView = ({
  duelId,
  initialMode,
}: {
  duelId?: string;
  /** Preselected on the invite, when coming from a mode's page. */
  initialMode?: string;
}) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const { useIsViewActive } = useHooks();
  const onScreen = useIsViewActive?.() ?? true;
  const play = useGameDuel(duelId, onScreen);
  const duel = play.data;
  const [countdownDoneFor, setCountdownDoneFor] = useState<string | null>(null);
  useLeaveWarning(
    duelId && gameDuelPath(duelId),
    duel?.status === "active" && duel.joined,
    onScreen,
  );
  const otherId =
    duel?.opponent?.userId ?? (duel?.open ? duel.hostId : undefined);
  const opponentName =
    useUserProfile(otherId).data?.username ?? t("daily.duel.opponent");

  const body = () => {
    if (!duelId)
      return (
        <>
          <Banner />
          <Paper withBorder radius={14} className={"!bg-paper-7 p-4 sm:p-6"}>
            <Stack className={"mx-auto w-full max-w-[480px] gap-4"}>
              <Stack className={"gap-1 text-center"}>
                <Title order={2} fz={{ base: 24, sm: 28 }} lh={1.15}>
                  {t("daily.duel.games.headline")}
                </Title>
                <Text fz={14} c={"dimmed"}>
                  {t("daily.duel.games.description")}
                </Text>
              </Stack>
              <Invite initialMode={initialMode} />
              <Text fz={13} c={"dimmed"} ta={"center"}>
                {t("daily.duel.note")}
              </Text>
            </Stack>
          </Paper>
          <GameDuelHistory />
        </>
      );
    if (!userId)
      return (
        <>
          <Banner />
          <DuelPanel>
            <Text>{t("daily.duel.signIn")}</Text>
            <Button onClick={() => void redirectToAuth()}>
              {t("daily.duel.signInAction")}
            </Button>
          </DuelPanel>
        </>
      );
    if (play.isError && !duel)
      return (
        <>
          <Banner />
          <DuelPanel>
            {/* A bad or unknown address, as opposed to a failed read. */}
            {[400, 404].includes(
              (play.error as { status?: number }).status!,
            ) ? (
              <>
                <Text>{t("daily.duel.notFound")}</Text>
                <Invite />
              </>
            ) : (
              <>
                <Text>{t("daily.duel.loadFailed")}</Text>
                <Button
                  loading={play.isFetching}
                  onClick={() => void play.refetch()}
                >
                  {t("daily.duel.retry")}
                </Button>
              </>
            )}
          </DuelPanel>
        </>
      );
    if (!duel) return <Skeleton h={320} radius={14} />;

    const lobby = (invited: boolean) => (
      <DuelLobby
        path={gameDuelPath(duel.id)}
        userId={userId}
        opponentId={otherId}
        invited={invited}
        ready={duel.ready}
        setup={`${t(`daily.modes.${duel.mode}.name`)} · ${t("daily.duel.games.setup", GAME_DUEL_RULES[duel.mode])}`}
        opponentReady={!!duel.opponent?.ready}
        expiresAt={duel.expiresAt!}
        clockOffset={play.clockOffset}
        busy={play.isMoving}
        onJoin={play.join}
        onReady={play.ready}
        onCancel={play.leave}
      />
    );

    if (duel.open) return lobby(true);
    if (!duel.joined || duel.status === "cancelled")
      return (
        <>
          <Banner />
          <DuelPanel>
            <Text>{t("daily.duel.unavailable")}</Text>
            <Invite initialMode={duel.mode} />
          </DuelPanel>
        </>
      );

    if (duel.status === "waiting") return lobby(false);

    if (duel.status === "active") {
      const waitingStart =
        !!duel.startsAt &&
        countdownDoneFor !== duel.startsAt &&
        Date.parse(duel.startsAt) > Date.parse(duel.serverTime);
      if (waitingStart || duel.rounds.length === 0)
        return (
          <DuelCountdown
            startsAt={duel.startsAt!}
            clockOffset={play.clockOffset}
            onElapsed={() => setCountdownDoneFor(duel.startsAt!)}
            userId={userId}
            opponentId={duel.opponent!.userId}
            opponentName={opponentName}
            rules={t("daily.duel.games.rules")}
          />
        );
      return (
        <GameDuelMatch
          duel={duel}
          userId={userId}
          clockOffset={play.clockOffset}
          opponentName={opponentName}
          play={play}
        />
      );
    }

    return (
      <GameDuelResult
        duel={duel}
        userId={userId}
        opponentName={opponentName}
        again={<Invite initialMode={duel.mode} />}
      />
    );
  };

  // The specs table needs the width.
  const wide = duel?.status === "active" && duel.mode === "specs";

  return (
    <Stack className={"mx-auto mb-8 w-full gap-4"} maw={wide ? 1080 : 760}>
      <Group wrap={"nowrap"} className={"gap-2"}>
        <IconSwords size={28} aria-hidden className={"shrink-0"} />
        <Title order={1} fz={{ base: 24, sm: 28 }} lh={1.2}>
          {t("daily.duel.games.title")}
        </Title>
      </Group>
      {body()}
    </Stack>
  );
};

export { GameDuelView };
