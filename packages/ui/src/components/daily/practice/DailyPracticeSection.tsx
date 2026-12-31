import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  DailyHubTile,
  DailyHubTileAction,
  DailyHubSection,
} from "#@/components/daily/view/DailyHubSection";

export const DAILY_PRACTICE_MODES = ["cover", "specs", "word-search"] as const;
export type DailyPracticeMode = (typeof DAILY_PRACTICE_MODES)[number];

export const isDailyPracticeMode = (value: unknown): value is DailyPracticeMode =>
  DAILY_PRACTICE_MODES.includes(value as DailyPracticeMode);

/**
 * The unlimited Cover, Specs and word search rounds, as their own category beside the day's puzzles.
 */
const DailyPracticeSection = () => {
  const { t } = useTranslation();

  return (
    <DailyHubSection
      title={t("daily.practice.section")}
      caption={
        <Text component={"span"} fz={12} className={"text-faint"}>
          {t("daily.practice.noLimit")}
        </Text>
      }
    >
      <div className={"grid grid-cols-1 gap-3 sm:grid-cols-3"}>
        {DAILY_PRACTICE_MODES.map((mode) => (
          <DailyHubTile
            key={mode}
            poster
            href={`/daily/${mode}/practice`}
            art={mode}
            title={t(`daily.modes.${mode}.name`)}
            description={t(`daily.practice.${mode}.description`)}
            aside={<DailyHubTileAction>{t("daily.practice.train")}</DailyHubTileAction>}
          />
        ))}
      </div>
    </DailyHubSection>
  );
};

export { DailyPracticeSection };
