import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DailyHubSection } from "#@/components/daily/view/DailyHubSection";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { Link } from "#@/util/link";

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
      <Link
        href={"/daily/duel"}
        className={
          "flex flex-col overflow-hidden rounded-[12px] border border-solid border-line bg-paper-8 text-inherit no-underline transition-colors hover:border-line-strong"
        }
      >
        <DailyModeArt mode={"word-search"} className={"h-28 sm:h-36"} />
        <span className={"flex flex-col gap-1 p-4"}>
          <Text component={"span"} fz={16} fw={700} c="var(--gn-text)">
            {t("daily.duel.title")}
          </Text>
          <Text component={"span"} fz={13} c={"var(--gn-text-subtle)"}>
            {t("daily.duel.description")}
          </Text>
        </span>
      </Link>
    </DailyHubSection>
  );
};

export { DailyDuelSection };
