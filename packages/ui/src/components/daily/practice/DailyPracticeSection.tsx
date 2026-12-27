import { Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DailyModeArt } from "#@/components/daily/view/DailyModeArt";
import { Link } from "#@/util/link";

export const DAILY_PRACTICE_MODES = ["cover", "specs", "word-search"] as const;
export type DailyPracticeMode = (typeof DAILY_PRACTICE_MODES)[number];

export const isDailyPracticeMode = (
  value: unknown,
): value is DailyPracticeMode =>
  DAILY_PRACTICE_MODES.includes(value as DailyPracticeMode);

/**
 * The unlimited Cover, Specs and word search rounds, as their own category under the day's puzzles.
 */
const DailyPracticeSection = () => {
  const { t } = useTranslation();

  return (
    <section className={"mt-2 flex flex-col gap-3 sm:mt-3"}>
      <div className={"flex items-baseline justify-between gap-3"}>
        <Title order={2} fz={{ base: 18, sm: 22 }}>
          {t("daily.practice.section")}
        </Title>
        <Text fz={12} className={"text-faint"}>
          {t("daily.practice.noLimit")}
        </Text>
      </div>
      {/* Rows on phones; the day's card shape, three across, from `sm`. */}
      <div className={"grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"}>
        {DAILY_PRACTICE_MODES.map((mode) => (
          <Link
            key={mode}
            href={`/daily/${mode}/practice`}
            className={
              "flex min-w-0 overflow-hidden rounded-[14px] border border-solid border-line bg-paper-8 text-inherit no-underline transition-colors hover:border-line-strong sm:flex-col"
            }
          >
            <DailyModeArt
              mode={mode}
              className={"w-32 shrink-0 sm:h-24 sm:w-full"}
            />
            <span className={"flex min-w-0 flex-col gap-1 p-3 sm:p-4"}>
              <Text component={"span"} fz={16} fw={700} lh={1.25}>
                {t(`daily.modes.${mode}.name`)}
              </Text>
              <Text component={"span"} fz={13} lh={1.35} c={"dimmed"}>
                {t(`daily.practice.${mode}.description`)}
              </Text>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export { DailyPracticeSection };
