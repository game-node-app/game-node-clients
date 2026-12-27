import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  useCardText,
  useDailyCards,
} from "#@/components/daily/cards/useDailyCards";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

/**
 * Today's Completa Aí at a glance: the question and part of the viewer's hand.
 * Renders nothing while the API does not offer the game.
 */
const DailyCardsTeaser = () => {
  const { t } = useTranslation();
  const cardText = useCardText();
  const { data } = useDailyCards();
  if (!data) return null;

  const played = data.playedCard;
  const canJudge = !!data.yesterday.pair;
  // Once played, the answer goes into the sentence instead of a lone card.
  const hand = played ? [] : data.hand.slice(0, 3);
  const [before, after = ""] = cardText(data.prompt).split("______");

  return (
    <div className={"flex flex-1 flex-col gap-3"}>
      <p
        className={cn(
          "m-0 text-lg font-extrabold leading-snug text-foreground",
          played && "my-auto py-4 text-xl",
        )}
      >
        {before}
        {played ? (
          <span
            className={"underline decoration-brand-5 decoration-2 underline-offset-4"}
          >
            {cardText(played).replace(/\.$/, "")}
          </span>
        ) : (
          <span
            aria-label={"______"}
            className={
              "inline-block w-20 border-0 border-b-2 border-solid border-brand-5"
            }
          />
        )}
        {after}
      </p>
      {hand.length > 0 && (
        <Link
          href={"/daily/cards"}
          className={"flex flex-1 items-center justify-center gap-2 no-underline"}
        >
          {hand.map((card) => (
            <span
              key={card.id}
              className={
                "flex h-28 min-w-0 max-w-36 flex-1 rounded-xl bg-foreground p-2.5 text-[13px] font-bold leading-snug text-paper-8 shadow-lg"
              }
            >
              <span className={"line-clamp-4"}>{cardText(card)}</span>
            </span>
          ))}
        </Link>
      )}
      <Link href={"/daily/cards"} className={"mt-auto block no-underline"}>
        <Button
          component={"span"}
          radius={"xl"}
          fullWidth
          variant={played && !canJudge ? "default" : "filled"}
        >
          {t(
            !played
              ? "daily.teaser.cards.play"
              : canJudge
                ? "daily.teaser.cards.judge"
                : "daily.teaser.cards.view",
          )}
        </Button>
      </Link>
    </div>
  );
};

export { DailyCardsTeaser };
