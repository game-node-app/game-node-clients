import { useTranslation } from "@repo/locales";
import { useCardText, useDailyCards } from "#@/components/daily/cards/useDailyCards";
import { DailyHubTile, DailyHubTileAction } from "#@/components/daily/view/DailyHubSection";

/** Hub link to the card game; stays hidden while the API does not offer it. */
const DailyCardsSection = () => {
  const { t } = useTranslation();
  const cardText = useCardText();
  const { data } = useDailyCards();
  if (!data) return null;

  return (
    <DailyHubTile
      href={"/daily/cards"}
      art={"cards"}
      title={t("daily.cards.title")}
      description={cardText(data.prompt)}
      aside={<DailyHubTileAction>{t("daily.cards.answer")}</DailyHubTileAction>}
    />
  );
};

export { DailyCardsSection };
