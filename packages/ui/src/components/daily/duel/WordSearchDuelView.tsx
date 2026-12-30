import { useEffect, useState } from "react";
import {
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconBolt, IconCheck, IconLink, IconSwords } from "@tabler/icons-react";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { DuelHistory } from "#@/components/daily/duel/DuelHistory";
import { DuelCardsInPlay, DuelLobby } from "#@/components/daily/duel/DuelLobby";
import { DuelMatch } from "#@/components/daily/duel/DuelMatch";
import { DuelResult } from "#@/components/daily/duel/DuelResult";
import { playDuelSound } from "#@/components/daily/duel/duelSounds";
import { DuelSetup } from "#@/components/daily/duel/DuelSetup";
import {
  type DuelOptions,
  useCreateWordSearchDuel,
  useWordSearchDuel,
} from "#@/components/daily/duel/useWordSearchDuel";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { useLeaveWarning } from "#@/components/daily/duel/useLeaveWarning";
import { DemoBoard } from "#@/components/daily/word-search/DailyWordSearchIntro";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { useRouter } from "#@/util/link";
import { useHooks } from "#@/context";
import classes from "./duel.module.css";

/** Invite a friend, or wait for the sign-in that both players need. */
const Invite = ({
  again,
  initial = { size: 8, difficulty: "medium" },
}: {
  again?: boolean;
  initial?: DuelOptions;
}) => {
  const [options, setOptions] = useState(initial);
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const router = useRouter();
  const create = useCreateWordSearchDuel(
    (id) => void router.push(`/daily/duel/${id}`),
  );

  return (
    <Stack className={"w-full gap-3"}>
      <DuelSetup value={options} onChange={setOptions} />
      <Button
        size={"lg"}
        fullWidth
        loading={create.isPending}
        leftSection={<IconSwords size={18} />}
        onClick={() =>
          userId ? create.mutate(options) : void redirectToAuth()
        }
      >
        {again ? t("daily.duel.again") : t("daily.duel.create")}
      </Button>
    </Stack>
  );
};

const STEPS = [
  { key: "invite", icon: IconLink },
  { key: "confirm", icon: IconCheck },
  { key: "play", icon: IconBolt },
] as const;

const Card = ({ children }: { children: React.ReactNode }) => (
  <Paper withBorder radius={14} className={"!bg-paper-7 p-4 sm:p-6"}>
    <Stack className={"items-center gap-3 text-center"}>{children}</Stack>
  </Paper>
);

/** Both players face off while the board is about to open. */
const DuelCountdown = ({
  seconds,
  userId,
  opponentId,
  opponentName,
}: {
  seconds: number;
  userId: string;
  opponentId: string;
  opponentName: string;
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    playDuelSound(seconds > 1 ? "tick" : "go");
  }, [seconds]);

  return (
    <Card>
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
        {t("daily.duel.rules")}
      </Text>
    </Card>
  );
};

const Banner = () => (
  <DailyModeArt mode={"duel"} className={"aspect-[4/1] w-full rounded-lg"} />
);

/** A duel between two players: invite, confirmation, match and result. */
const WordSearchDuelView = ({ duelId }: { duelId?: string }) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const { useIsViewActive } = useHooks();
  const onScreen = useIsViewActive?.() ?? true;
  const play = useWordSearchDuel(duelId, onScreen);
  const duel = play.data;
  useLeaveWarning(
    duelId,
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
            <div
              className={
                "flex flex-col items-center gap-5 md:flex-row md:gap-8"
              }
            >
              {/* The banner already sets the scene on a phone. */}
              <div className={"hidden w-[260px] shrink-0 md:block"}>
                <DemoBoard />
              </div>
              <Stack className={"w-full min-w-0 flex-1 gap-4"}>
                <Stack className={"gap-1 text-center md:text-left"}>
                  <Title order={2} fz={{ base: 24, sm: 28 }} lh={1.15}>
                    {t("daily.duel.headline")}
                  </Title>
                  <Text fz={14} c={"dimmed"}>
                    {t("daily.duel.description")}
                  </Text>
                </Stack>
                {/* Below the button on a phone, where height is scarce. */}
                <ol
                  className={
                    "order-last m-0 flex list-none flex-col gap-3 p-0 md:order-none"
                  }
                >
                  {STEPS.map(({ key, icon: Icon }) => (
                    <li key={key} className={"flex items-center gap-3"}>
                      <span
                        aria-hidden
                        className={
                          "flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-5"
                        }
                      >
                        <Icon size={18} />
                      </span>
                      <Text fz={14}>{t(`daily.duel.steps.${key}`)}</Text>
                    </li>
                  ))}
                </ol>
                <Invite />
                <Text fz={13} c={"dimmed"} ta={"center"}>
                  {t("daily.duel.note")}
                </Text>
              </Stack>
            </div>
          </Paper>
          <DuelHistory />
          <DuelCardsInPlay />
        </>
      );
    if (!userId)
      return (
        <>
          <Banner />
          <Card>
            <Text>{t("daily.duel.signIn")}</Text>
            <Button onClick={() => void redirectToAuth()}>
              {t("daily.duel.signInAction")}
            </Button>
          </Card>
        </>
      );
    if (play.isError && !duel)
      return (
        <>
          <Banner />
          <Card>
            {/* A bad or unknown address, as opposed to a failed read. */}
            {[400, 404].includes((play.error as { status?: number }).status!) ? (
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
          </Card>
        </>
      );
    if (!duel) return <Skeleton h={320} radius={14} />;

    const lobby = (invited: boolean) => (
      <DuelLobby
        duelId={duel.id}
        userId={userId}
        opponentId={otherId}
        invited={invited}
        ready={duel.ready}
        setup={`${t(`daily.duel.levels.${duel.difficulty}`)} · ${duel.size} × ${duel.size}`}
        opponentReady={!!duel.opponent?.ready}
        secondsLeft={Math.max(
          0,
          Math.ceil((Date.parse(duel.expiresAt!) - play.now) / 1000),
        )}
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
          <Card>
            <Text>{t("daily.duel.unavailable")}</Text>
            <Invite />
          </Card>
        </>
      );

    if (duel.status === "waiting") return lobby(false);

    if (duel.status === "active") {
      const countdown = Math.ceil(
        (Date.parse(duel.startsAt!) - play.now) / 1000,
      );
      if (countdown > 0 || duel.rows.length === 0)
        return (
          <DuelCountdown
            seconds={Math.max(countdown, 1)}
            userId={userId}
            opponentId={duel.opponent!.userId}
            opponentName={opponentName}
          />
        );
      // The match covers the whole window: it must go with its screen.
      return onScreen ? (
        <DuelMatch
          duel={duel}
          userId={userId}
          now={play.now}
          opponentName={opponentName}
          play={play}
        />
      ) : null;
    }

    return (
      <DuelResult
        duel={duel}
        userId={userId}
        opponentName={opponentName}
        again={
          <Invite
            again
            initial={{
              size: duel.size,
              difficulty: duel.difficulty as DuelOptions["difficulty"],
            }}
          />
        }
      />
    );
  };

  return (
    <Stack className={"mx-auto mb-8 w-full max-w-[760px] gap-4"}>
      <Group wrap={"nowrap"} className={"gap-2"}>
        <IconSwords size={28} aria-hidden className={"shrink-0"} />
        <Title order={1} fz={{ base: 24, sm: 28 }} lh={1.2}>
          {t("daily.duel.title")}
        </Title>
      </Group>
      {body()}
    </Stack>
  );
};

export { WordSearchDuelView };
