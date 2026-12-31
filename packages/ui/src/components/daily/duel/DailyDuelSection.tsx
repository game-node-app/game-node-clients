import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DailyHubSection } from "#@/components/daily/view/DailyHubSection";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { Link } from "#@/util/link";

const DuelLink = ({
  href,
  art,
  title,
  description,
}: {
  href: string;
  art: "word-search" | "cover";
  title: string;
  description: string;
}) => (
  <Link
    href={href}
    className={
      "flex flex-col overflow-hidden rounded-[12px] border border-solid border-line bg-paper-8 text-inherit no-underline transition-colors hover:border-line-strong"
    }
  >
    <DailyModeArt mode={art} className={"h-28 sm:h-36"} />
    <span className={"flex flex-col gap-1 p-4"}>
      <Text component={"span"} fz={16} fw={700} c="var(--gn-text)">
        {title}
      </Text>
      <Text component={"span"} fz={13} c={"var(--gn-text-subtle)"}>
        {description}
      </Text>
    </span>
  </Link>
);

/** Hub links to the duels: the guessing modes and the word search. */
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
      <DuelLink
        href={"/daily/duel/games"}
        art={"cover"}
        title={t("daily.duel.games.title")}
        description={t("daily.duel.games.card")}
      />
      <DuelLink
        href={"/daily/duel"}
        art={"word-search"}
        title={t("daily.duel.title")}
        description={t("daily.duel.description")}
      />
    </DailyHubSection>
  );
};

export { DailyDuelSection };
