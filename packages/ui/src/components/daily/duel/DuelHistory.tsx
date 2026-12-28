import { useState } from "react";
import { Button, Paper, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { WordSearchDuelHistoryItemDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useDuelHistory } from "#@/components/daily/duel/useWordSearchDuel";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

/** Shown before asking for the rest. */
const FIRST = 5;

const outcomeOf = (item: WordSearchDuelHistoryItemDto, userId: string) =>
  !item.winnerId ? "draw" : item.winnerId === userId ? "won" : "lost";

const Row = ({
  item,
  userId,
}: {
  item: WordSearchDuelHistoryItemDto;
  userId: string;
}) => {
  const { t, i18n } = useTranslation();
  const name =
    useUserProfile(item.opponentId).data?.username ?? t("daily.duel.opponent");
  const outcome = outcomeOf(item, userId);
  const date = new Intl.DateTimeFormat(i18n.language, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(item.finishedAt));

  return (
    <li>
      <Link
        href={`/daily/duel/${item.id}`}
        className={
          "flex items-center gap-3 rounded-lg bg-paper-8 p-2.5 text-foreground no-underline hover:bg-paper-6 focus-visible:outline-2 focus-visible:outline-focus"
        }
      >
        <UserAvatar
          userId={item.opponentId}
          size={36}
          radius={"xl"}
          name={name}
        />
        <span className={"min-w-0 flex-1"}>
          <span className={"block truncate text-sm font-bold"}>{name}</span>
          <span className={"block truncate text-xs text-muted"}>
            {item.theme ?? t("daily.wordSearch.mixed")} · {date}
          </span>
        </span>
        {/* The score says how it went: lit for a win, dim for a loss. */}
        <span
          className={cn(
            "shrink-0 text-right",
            outcome === "won" && "text-brand-5",
            outcome === "lost" && "text-muted",
          )}
        >
          <span className={"block text-lg font-black tabular-nums"}>
            {item.found} × {item.opponentFound}
          </span>
          <span className={"block text-xs"}>
            {t(`daily.duel.history.${outcome}`)}
          </span>
        </span>
      </Link>
    </li>
  );
};

/** The viewer's past duels, and how they went. */
const DuelHistory = () => {
  const { t } = useTranslation();
  const userId = useUserId();
  const items = useDuelHistory().data;
  const [all, setAll] = useState(false);

  // Nothing to say to a visitor, or while the list is on its way.
  if (!userId || !items) return null;
  const total = { won: 0, lost: 0, draw: 0 };
  for (const item of items) total[outcomeOf(item, userId)] += 1;

  return (
    <Paper withBorder radius={14} className={"!bg-paper-7 p-4"}>
      <div
        className={"mb-3 flex flex-wrap items-baseline justify-between gap-2"}
      >
        <Text fz={13} fw={600}>
          {t("daily.duel.history.title")}
        </Text>
        {items.length > 0 && (
          <Text fz={13} c={"dimmed"}>
            {t("daily.duel.history.record", total)}
          </Text>
        )}
      </div>
      {items.length === 0 ? (
        <Text fz={13} c={"dimmed"}>
          {t("daily.duel.history.empty")}
        </Text>
      ) : (
        <ul className={"m-0 flex list-none flex-col gap-2 p-0"}>
          {(all ? items : items.slice(0, FIRST)).map((item) => (
            <Row key={item.id} item={item} userId={userId} />
          ))}
        </ul>
      )}
      {items.length > FIRST && (
        <Button
          variant={"subtle"}
          size={"compact-sm"}
          mt={"sm"}
          onClick={() => setAll(!all)}
        >
          {all ? t("daily.duel.history.less") : t("daily.duel.history.more")}
        </Button>
      )}
    </Paper>
  );
};

export { DuelHistory };
