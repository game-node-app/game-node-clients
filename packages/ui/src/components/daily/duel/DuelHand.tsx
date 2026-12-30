import { type CSSProperties, useEffect } from "react";
import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconTrash } from "@tabler/icons-react";
import {
  DuelCardChip,
  DuelCardFace,
  duelCardStyle,
} from "#@/components/daily/duel/DuelCardFace";
import type { DuelCard } from "#@/components/daily/duel/useWordSearchDuel";
import { cn } from "#@/util/cn";
import classes from "./duel.module.css";

/** The server holds at most this many; one above waits for a discard. */
const HAND_LIMIT = 2;

interface Props {
  hand: DuelCard[];
  /** Seconds before the next power may be used. */
  cooldown: number;
  /** Flat cards, for screens too small for the fan. */
  compact?: boolean;
  onUse: (card: DuelCard) => void;
  onDiscard: (card: DuelCard) => void;
}

const DuelHand = ({ hand, cooldown, compact, onUse, onDiscard }: Props) => {
  const { t } = useTranslation();
  const full = hand.length > HAND_LIMIT;
  const waiting = !full && cooldown > 0;
  const act = (card: DuelCard) => (full ? onDiscard(card) : onUse(card));

  // Keys 1 to 3 play the card in that place.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey)
        return;
      const card = hand[Number(event.key) - 1];
      if (card && !waiting) act(card);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className={"flex w-full flex-col items-center gap-1.5"}>
      <Text fz={compact ? 12 : 13} fw={700} ta={"center"} aria-live={"polite"}>
        {full
          ? t("daily.duel.discardPrompt")
          : waiting
            ? t("daily.duel.cooldown", { seconds: cooldown })
            : hand.length
              ? t("daily.duel.hand")
              : t("daily.duel.handEmpty")}
      </Text>
      <div
        className={cn(
          "flex justify-center",
          compact ? "w-full gap-3 px-1.5 pt-1" : "min-h-[206px] items-end pt-3",
        )}
      >
        {hand.length === 0 &&
          [-5, 5].map((tilt) => (
            <span
              key={tilt}
              aria-hidden
              style={{
                transform: compact ? undefined : `rotate(${tilt}deg)`,
              }}
              className={cn(
                "flex items-center justify-center rounded-lg border-2 border-dashed border-line-strong font-black text-muted",
                compact
                  ? "h-16 flex-1 text-2xl"
                  : "mx-1 h-[188px] w-[128px] text-4xl",
              )}
            >
              ?
            </span>
          ))}
        {hand.map((card, index) => {
          const fromMiddle = index - (hand.length - 1) / 2;
          // Two copies of a card may be held.
          const copy = hand.slice(0, index).filter((c) => c === card).length;
          return (
            <button
              key={`${card}-${copy}`}
              type={"button"}
              disabled={waiting}
              onClick={() => act(card)}
              style={
                {
                  ...duelCardStyle(card),
                  "--tilt": `${fromMiddle * 8}deg`,
                  "--drop": `${Math.abs(fromMiddle) * 6}px`,
                } as CSSProperties
              }
              className={cn(
                "relative cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default",
                compact ? "min-w-0 flex-1 disabled:opacity-50" : "mx-1",
                !compact && classes.slot,
                !compact && !waiting && !full && classes.playable,
              )}
            >
              {compact ? (
                <DuelCardChip card={card} />
              ) : (
                <DuelCardFace card={card} />
              )}
              {waiting && (
                <span
                  aria-hidden
                  className={
                    "absolute inset-0 flex items-center justify-center text-3xl font-black tabular-nums text-foreground"
                  }
                >
                  {cooldown}
                </span>
              )}
              {full && (
                <span
                  aria-hidden
                  className={
                    "absolute -right-1.5 -top-1.5 flex size-7 items-center justify-center rounded-full border border-solid border-line-strong bg-paper-8 text-foreground"
                  }
                >
                  <IconTrash size={15} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export { DuelHand };
