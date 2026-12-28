import { useTranslation } from "@repo/locales";
import {
  DuelCardFace,
  duelCardStyle,
} from "#@/components/daily/duel/DuelCardFace";
import type { DuelPlay } from "#@/components/daily/duel/useDuelFeedback";
import { cn } from "#@/util/cn";
import classes from "./duel.module.css";

/** The card just played, large in the middle; it never takes a touch. */
const DuelSpotlight = ({
  play,
  opponentName,
}: {
  play: DuelPlay;
  opponentName: string;
}) => {
  const { t } = useTranslation();
  const card = t(`daily.duel.cards.${play.card}.name`);

  return (
    <div
      key={play.id}
      aria-hidden
      style={duelCardStyle(play.card)}
      className={
        "pointer-events-none fixed inset-0 z-[400] flex items-center justify-center"
      }
    >
      <span className={cn("absolute inset-0", classes.flash)} />
      <div
        className={cn(
          "relative flex flex-col items-center gap-3",
          classes.spotlight,
        )}
      >
        <span
          className={
            "rounded-full border border-solid border-line-strong bg-paper-8 px-4 py-1.5 text-sm font-bold text-foreground"
          }
        >
          {play.reflected
            ? play.card === "mirror"
              ? t("daily.duel.mirrored")
              : t("daily.duel.cameBack", { card })
            : play.blocked
              ? t("daily.duel.blocked")
              : play.mine
                ? t("daily.duel.youPlayed", { card, name: opponentName })
                : t("daily.duel.theyPlayed", { card, name: opponentName })}
        </span>
        <DuelCardFace card={play.card} large />
      </div>
    </div>
  );
};

export { DuelSpotlight };
