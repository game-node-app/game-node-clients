import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  DailyHubTile,
  DailyHubTileAction,
  DailyHubSection,
} from "#@/components/daily/view/DailyHubSection";

/** Hub link to the word search duel. */
const DailyDuelSection = () => {
  const { t } = useTranslation();
  return (
    <DailyHubSection
      title={t("daily.duel.section")}
      caption={
        <Text component={"span"} fz={12} className={"text-faint"}>
          {t("daily.duel.unranked")}
        </Text>
      }
    >
      <DailyHubTile
        href={"/daily/duel"}
        art={"word-search"}
        title={t("daily.duel.title")}
        description={t("daily.duel.description")}
        aside={<DailyHubTileAction>{t("daily.hub.play")}</DailyHubTileAction>}
      />
    </DailyHubSection>
  );
};

export { DailyDuelSection };
