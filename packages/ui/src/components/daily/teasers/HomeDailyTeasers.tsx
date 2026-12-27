import type { ReactNode } from "react";
import { useTranslation } from "@repo/locales";
import { useCardBackdrop } from "#@/components/daily/cards/useCardBackdrop";
import { useDailyCards } from "#@/components/daily/cards/useDailyCards";
import { useDailyTodayResults } from "#@/components/daily/hooks/useDailyTodayResults";
import { DailyCardsTeaser } from "#@/components/daily/teasers/DailyCardsTeaser";
import { DailyWordSearchTeaser } from "#@/components/daily/teasers/DailyWordSearchTeaser";

const Block = ({
  title,
  art,
  children,
}: {
  title: string;
  /** Game art filling the whole card. */
  art?: string;
  children: ReactNode;
}) => (
  <section
    className={
      "relative isolate flex h-full w-full flex-col gap-3 overflow-hidden rounded-xl border border-solid border-line bg-paper-1 p-[18px]"
    }
  >
    {art && (
      <span aria-hidden className={"pointer-events-none absolute inset-0 -z-10"}>
        <img src={art} alt={""} className={"h-full w-full object-cover"} />
        {/* The card's own surface over the art, so theme text stays readable. */}
        <span className={"absolute inset-0 bg-paper-1/70"} />
      </span>
    )}
    <h2 className={"m-0 text-[16px] font-semibold text-foreground"}>{title}</h2>
    {children}
  </section>
);

/** The home's invitations to the two Daily games that show what you'd play. */
const HomeDailyTeasers = () => {
  const { t } = useTranslation();
  const { data: cards } = useDailyCards();
  const art = useCardBackdrop(cards?.prompt.gameId);
  const { entries } = useDailyTodayResults();
  const hasWordSearch = entries.some(
    ({ puzzle }) => puzzle.mode === "word-search",
  );

  return (
    <>
      {cards && (
        <Block title={t("daily.cards.title")} art={art}>
          <DailyCardsTeaser />
        </Block>
      )}
      {hasWordSearch && (
        <Block title={t("daily.modes.word-search.name")}>
          <DailyWordSearchTeaser />
        </Block>
      )}
    </>
  );
};

export { HomeDailyTeasers };
