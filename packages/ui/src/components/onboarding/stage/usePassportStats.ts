import { useTranslation } from "@repo/locales";
import { useAllObtainedAchievements } from "#@/components/achievement/hooks/useAllObtainedAchievements";
import {
  formatNumber,
  formatPlaytimeHours,
  useFormatLocale,
} from "#@/components/events/util/format";
import { useProfileMetricsOverview } from "#@/components/profile/hooks/useProfileMetricsOverview";
import type { OnboardingPassportStat } from "../types";

/**
 * The viewer's real numbers for the living stage. A number that has not been
 * read yet is left out instead of being shown as a zero.
 */
export function usePassportStats(
  userId: string | null | undefined,
): OnboardingPassportStat[] {
  const { t } = useTranslation();
  const locale = useFormatLocale();
  const { data: metrics } = useProfileMetricsOverview(userId ?? "");
  const { data: achievements } = useAllObtainedAchievements(
    userId ?? undefined,
  );

  if (!metrics) return [];

  const stats: OnboardingPassportStat[] = [];
  const games = formatNumber(metrics.totalGames, locale);
  const hours = formatPlaytimeHours(metrics.totalEstimatedPlaytime, locale);

  if (games != null) {
    stats.push({ label: t("onboarding.common.statGames"), value: games });
  }
  if (hours != null) {
    stats.push({
      label: t("onboarding.common.statHours"),
      value: t("onboarding.common.hours", { hours }),
    });
  }
  if (achievements) {
    stats.push({
      label: t("onboarding.common.statAchievements"),
      value: formatNumber(achievements.length, locale) ?? "0",
    });
  }

  return stats;
}
