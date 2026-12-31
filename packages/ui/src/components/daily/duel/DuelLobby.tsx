import type { ReactNode } from "react";
import {
  ActionIcon,
  Button,
  CopyButton,
  Paper,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconCheck,
  IconClock,
  IconCopy,
  IconQuestionMark,
  IconShare,
} from "@tabler/icons-react";
import {
  DUEL_CARD_INFO,
  DuelCardChip,
  DuelCardFace,
} from "#@/components/daily/duel/DuelCardFace";
import { useCountdownSeconds } from "#@/components/daily/duel/DuelClock";
import type { DuelCard } from "#@/components/daily/duel/useWordSearchDuel";
import { formatDailyTime } from "#@/components/daily/util/wordSearchTime";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { useHooks } from "#@/context";
import { PROJECT_CONTEXT } from "#@/util/projectContext";

/** One side of the duel; without a player it is a seat still to be taken. */
const Seat = ({ userId, status }: { userId?: string; status: string }) => {
  const { t } = useTranslation();
  const username = useUserProfile(userId).data?.username;

  return (
    <div className={"flex min-w-0 flex-col items-center gap-2"}>
      {userId ? (
        <UserAvatar userId={userId} size={72} radius={"xl"} name={username} />
      ) : (
        <span
          aria-hidden
          className={
            "flex size-[72px] items-center justify-center rounded-full border-2 border-dashed border-line-strong text-muted motion-safe:animate-pulse"
          }
        >
          <IconQuestionMark size={28} />
        </span>
      )}
      <Text fw={700} className={"w-full truncate text-center"}>
        {userId ? (username ?? "…") : t("daily.duel.opponent")}
      </Text>
      <Text fz={13} c={"dimmed"} ta={"center"} aria-live={"polite"}>
        {status}
      </Text>
    </div>
  );
};

/** The invite to send: the address itself, to copy or hand to another app. */
const InviteLink = ({ path }: { path: string }) => {
  const { t } = useTranslation();
  const { shareText } = useHooks();
  // The lobby only renders after the duel loads, so there is always a window.
  // The app's own address opens nowhere else: it sends the website's.
  const link =
    PROJECT_CONTEXT?.client === "mobile"
      ? `https://gamenode.app${path}`
      : window.location.href;
  const shareable = !!shareText || typeof navigator.share === "function";
  // A dismissed share sheet rejects, which is not an error.
  const share = () =>
    void (shareText ? shareText(link) : navigator.share({ url: link })).catch(
      () => {},
    );

  return (
    <Stack className={"w-full gap-2"}>
      {shareable && (
        <Button
          size={"md"}
          fullWidth
          leftSection={<IconShare size={18} />}
          onClick={share}
        >
          {t("daily.duel.share")}
        </Button>
      )}
      <CopyButton value={link}>
        {({ copied, copy }) => (
          <>
            <TextInput
              readOnly
              value={link}
              aria-label={t("daily.duel.linkLabel")}
              onFocus={(event) => event.currentTarget.select()}
              rightSection={
                <ActionIcon
                  variant={"subtle"}
                  aria-label={t("daily.duel.copy")}
                  onClick={copy}
                >
                  {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                </ActionIcon>
              }
            />
            <Button
              variant={shareable ? "default" : "filled"}
              size={"md"}
              fullWidth
              leftSection={
                copied ? <IconCheck size={18} /> : <IconCopy size={18} />
              }
              onClick={copy}
            >
              {copied ? t("daily.duel.copied") : t("daily.duel.copy")}
            </Button>
          </>
        )}
      </CopyButton>
    </Stack>
  );
};

/** What is at stake: the cards, from the weakest to the joker. */
const DuelCardsInPlay = () => {
  const { t } = useTranslation();

  return (
    <Paper withBorder radius={14} className={"!bg-paper-7 p-4"}>
      <Text fz={13} fw={600} mb={4}>
        {t("daily.duel.cardsTitle")}
      </Text>
      <Text fz={13} c={"dimmed"} mb={"sm"}>
        {t("daily.duel.rules")}
      </Text>
      {/* Ten tall cards are a long scroll on a phone: there they lie flat. */}
      <ul className={"m-0 flex list-none flex-col gap-3 p-0 pl-1.5 md:hidden"}>
        {(Object.keys(DUEL_CARD_INFO) as DuelCard[]).map((card) => (
          <li key={card}>
            <DuelCardChip card={card} />
          </li>
        ))}
      </ul>
      <ul
        className={
          "m-0 hidden list-none flex-wrap justify-center gap-4 px-2 py-3 md:flex"
        }
      >
        {(Object.keys(DUEL_CARD_INFO) as DuelCard[]).map((card) => (
          <li key={card}>
            <DuelCardFace card={card} />
          </li>
        ))}
      </ul>
    </Paper>
  );
};

/** Isolated expiry badge so the lobby never re-renders for the countdown. */
const InviteExpiryBadge = ({
  expiresAt,
  clockOffset,
}: {
  expiresAt: string;
  clockOffset: number;
}) => {
  const { t } = useTranslation();
  const secondsLeft = useCountdownSeconds(expiresAt, clockOffset);

  return (
    <span
      className={
        "flex items-center gap-1.5 rounded-full bg-paper-8 px-3 py-1 text-[13px] tabular-nums text-muted"
      }
    >
      <IconClock size={14} aria-hidden />
      {t("daily.duel.expiresIn", {
        time: formatDailyTime(secondsLeft),
      })}
    </span>
  );
};

interface Props {
  /** The match's address, for the invite link. */
  path: string;
  /** Under the lobby: what is worth reading while waiting. */
  footer?: ReactNode;
  /** The player looking at the screen. */
  userId: string;
  /** The other side: the guest, or the host of an invite not yet accepted. */
  opponentId?: string;
  /** The viewer received the link and hasn't accepted yet. */
  invited: boolean;
  ready: boolean;
  opponentReady: boolean;
  /** The difficulty and grid the host picked. */
  setup: string;
  /** Server ISO timestamp when the invite lapses. */
  expiresAt: string;
  /** Server minus local clock offset in milliseconds. */
  clockOffset: number;
  busy: boolean;
  onJoin: () => void;
  onReady: () => void;
  onCancel: () => void;
}

/** Before the match: who is in, what is missing and how long the invite lasts. */
const DuelLobby = ({
  path,
  footer,
  userId,
  opponentId,
  invited,
  ready,
  opponentReady,
  setup,
  expiresAt,
  clockOffset,
  busy,
  onJoin,
  onReady,
  onCancel,
}: Props) => {
  const { t } = useTranslation();
  const opponentName =
    useUserProfile(opponentId).data?.username ?? t("daily.duel.opponent");
  const status = (done: boolean) =>
    done ? t("daily.duel.readyDone") : t("daily.duel.notReady");
  const headline = invited
    ? t("daily.duel.invitedBy", { name: opponentName })
    : opponentId
      ? t("daily.duel.confirm", { name: opponentName })
      : t("daily.duel.waiting");

  return (
    <Stack className={"gap-4"}>
      <Paper withBorder radius={14} className={"!bg-paper-7 p-4 sm:p-6"}>
        <Stack className={"mx-auto w-full max-w-[420px] items-center gap-5"}>
          <InviteExpiryBadge expiresAt={expiresAt} clockOffset={clockOffset} />
          <Stack className={"items-center gap-1"}>
            <Text fw={600} ta={"center"}>
              {headline}
            </Text>
            <Text fz={13} c={"dimmed"}>
              {setup}
            </Text>
          </Stack>
          <div
            className={
              "grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3"
            }
          >
            <Seat
              userId={userId}
              status={invited ? t("daily.duel.invited") : status(ready)}
            />
            <span aria-hidden className={"pt-6 text-xl font-black text-muted"}>
              VS
            </span>
            <Seat
              userId={opponentId}
              status={
                !opponentId
                  ? t("daily.duel.emptySeat")
                  : invited
                    ? t("daily.duel.waitingYou")
                    : status(opponentReady)
              }
            />
          </div>
          {invited ? (
            <Button size={"lg"} fullWidth loading={busy} onClick={onJoin}>
              {t("daily.duel.join")}
            </Button>
          ) : opponentId ? (
            <Button
              size={"lg"}
              fullWidth
              disabled={ready}
              loading={busy}
              onClick={onReady}
            >
              {ready ? t("daily.duel.readyDone") : t("daily.duel.ready")}
            </Button>
          ) : (
            <InviteLink path={path} />
          )}
          {!invited && (
            <Button
              variant={"subtle"}
              color={"gray"}
              fullWidth
              onClick={onCancel}
            >
              {t("daily.duel.cancel")}
            </Button>
          )}
        </Stack>
      </Paper>
      {footer}
    </Stack>
  );
};

export { DuelLobby, DuelCardsInPlay };
