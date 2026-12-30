import { type ReactNode, useState } from "react";
import { ActionIcon, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconCrown,
  IconShield,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import { isDuelSoundOn, setDuelSound } from "./duelSounds";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { cn } from "#@/util/cn";

export interface DuelSide {
  userId: string;
  name: string;
  found: number;
  shielded?: boolean;
  winner?: boolean;
  /** Under the name: cards held, an attack in effect. */
  note?: ReactNode;
}

const Side = ({
  side,
  total,
  mirrored,
  compact,
}: {
  side: DuelSide;
  total: number;
  mirrored?: boolean;
  compact?: boolean;
}) => (
  <div
    className={cn(
      "flex min-w-0 flex-col",
      compact ? "gap-1" : "gap-2",
      mirrored ? "items-end text-right" : "items-start",
    )}
  >
    <div
      className={cn(
        "flex w-full min-w-0 items-center gap-2 sm:gap-3",
        mirrored && "flex-row-reverse",
      )}
    >
      <span
        className={cn(
          "relative shrink-0 rounded-full border-2 border-solid p-0.5",
          side.winner || side.shielded ? "border-brand-5" : "border-line",
        )}
      >
        <UserAvatar
          userId={side.userId}
          size={compact ? 32 : 44}
          radius={"xl"}
          name={side.name}
        />
        {(side.shielded || side.winner) && (
          <span
            aria-hidden
            className={
              "absolute -bottom-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-brand text-brand-filled-text"
            }
          >
            {side.winner ? <IconCrown size={14} /> : <IconShield size={14} />}
          </span>
        )}
      </span>
      <div className={"min-w-0"}>
        <Text fz={13} fw={700} truncate>
          {side.name}
        </Text>
        <Text
          fz={compact ? 22 : { base: 30, sm: 36 }}
          fw={900}
          lh={1}
          className={"tabular-nums"}
          aria-live={"polite"}
        >
          {side.found}
        </Text>
      </div>
    </div>
    <div
      aria-hidden
      className={cn("flex w-full gap-1", mirrored && "flex-row-reverse")}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            "flex-1 rounded-full transition-colors duration-500",
            compact ? "h-1.5" : "h-2",
            index < side.found ? "bg-brand-5" : "bg-paper-4",
          )}
        />
      ))}
    </div>
    <div className={cn("text-xs text-muted", compact ? "min-h-4" : "min-h-5")}>
      {side.note}
    </div>
  </div>
);

const SoundToggle = () => {
  const { t } = useTranslation();
  const [on, setOn] = useState(isDuelSoundOn);

  return (
    <ActionIcon
      variant={"subtle"}
      color={"gray"}
      aria-pressed={on}
      aria-label={t("daily.duel.sound")}
      onClick={() => {
        setDuelSound(!on);
        setOn(!on);
      }}
    >
      {on ? <IconVolume size={18} /> : <IconVolumeOff size={18} />}
    </ActionIcon>
  );
};

/** Both players face to face, with what sits between them. */
const DuelScoreboard = ({
  you,
  opponent,
  total,
  compact,
  children,
}: {
  you: DuelSide;
  opponent: DuelSide;
  total: number;
  /** Shorter, while the board needs the height. */
  compact?: boolean;
  children: ReactNode;
}) => (
  <div
    className={
      "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-5"
    }
  >
    <Side side={you} total={total} compact={compact} />
    <div className={"flex min-w-16 flex-col items-center gap-1 text-center"}>
      {children}
    </div>
    <Side side={opponent} total={total} compact={compact} mirrored />
  </div>
);

export { DuelScoreboard, SoundToggle };
