import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  useCardText,
  useDailyCards,
} from "#@/components/daily/cards/useDailyCards";
import { DailyHubSection } from "#@/components/daily/view/DailyHubSection";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { Link } from "#@/util/link";

/** Hub link to the card game; stays hidden while the API does not offer it. */
const DailyCardsSection = () => {
  const { t } = useTranslation();
  const cardText = useCardText();
  const { data } = useDailyCards();
  if (!data) return null;

  return (
    <DailyHubSection
      title={t("daily.cards.section")}
      caption={
        <Text component={"span"} fz={12} className={"text-faint"}>
          {t("daily.cards.unranked")}
        </Text>
      }
    >
      <Link
        href={"/daily/cards"}
        className={
          "flex flex-col overflow-hidden rounded-[12px] border border-solid border-line bg-paper-8 text-inherit no-underline transition-colors hover:border-line-strong"
        }
      >
        <DailyModeArt mode={"cards"} className={"h-28 sm:h-36"} />
        <span className={"flex flex-col gap-1 p-4"}>
          <Text component={"span"} fz={16} fw={700} c="var(--gn-text)">
            {t("daily.cards.title")}
          </Text>
          <Text component={"span"} fz={13} c={"var(--gn-text-subtle)"}>
            {cardText(data.prompt)}
          </Text>
        </span>
      </Link>
    </DailyHubSection>
  );
};

export { DailyCardsSection };
