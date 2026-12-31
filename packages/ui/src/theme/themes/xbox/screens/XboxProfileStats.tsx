import { Popover, Skeleton, Text, UnstyledButton } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  IconCalendarStats,
  IconChecklist,
  IconClock,
  IconDeviceGamepad2,
  IconInfoCircle,
} from "@tabler/icons-react";
import { useIsLibraryHidden } from "#@/components/library/hooks/useIsLibraryHidden";
import { useProfileMetricsOverview } from "#@/components/profile/hooks/useProfileMetricsOverview";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import type { ProfileStatsSimpleOverviewProps } from "#@/components/profile/view/ProfileStatsSimpleOverview";
import classes from "./XboxProfileView.module.css";

/**
 * The gamercard's numbers, set straight on the stage: games played, played this
 * year, hours and backlog completion. It follows the same library privacy rule
 * as `ProfileStatsView`: a hidden library hides every number here.
 */
const XboxProfileStats = ({ userId }: ProfileStatsSimpleOverviewProps) => {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const profileQuery = useUserProfile(userId);
  const { isHidden } = useIsLibraryHidden(userId, profileQuery.data);
  const metricsQuery = useProfileMetricsOverview(userId);

  // No profile (deleted/404) or a library this viewer cannot see: no numbers.
  if (!profileQuery.data || isHidden) {
    return null;
  }

  if (metricsQuery.isLoading) {
    return <Skeleton height={56} width={320} radius={"sm"} />;
  }

  const data = metricsQuery.data;

  if (!data) {
    return null;
  }

  const format = new Intl.NumberFormat(language).format;
  const finishedShare =
    data.totalGames > 0
      ? Math.round((data.totalFinishedGames / data.totalGames) * 100)
      : 0;
  const stats = [
    {
      value: format(data.totalPlayedGames),
      label: t("profile.stats.totalGamesPlayed"),
      icon: IconDeviceGamepad2,
    },
    {
      value: format(data.totalPlayedGamesInYear),
      label: t("profile.stats.playedThisYear"),
      icon: IconCalendarStats,
    },
    {
      value: format(Math.ceil(data.totalEstimatedPlaytime / 3600)),
      label: t("profile.stats.totalPlaytime"),
      icon: IconClock,
      note: `${t("profile.stats.playtimeNote1")} ${t("profile.stats.playtimeNote2")}`,
    },
    {
      value: `${finishedShare}%`,
      label: t("profile.stats.backlogTracking"),
      icon: IconChecklist,
      detail: `${format(data.totalFinishedGames)} / ${format(data.totalGames)}`,
    },
  ];

  return (
    <dl className={classes.stats} data-testid={"xbox-profile-stats"}>
      {stats.map((stat) => (
        <div key={stat.label} className={classes.stat}>
          <dt className={classes.statLabel}>
            <stat.icon size={18} className={classes.statIcon} aria-hidden />
            {stat.label}
            {stat.note && (
              <Popover width={260} position="top" withArrow shadow="md">
                <Popover.Target>
                  <UnstyledButton
                    className={classes.statInfo}
                    aria-label={stat.note}
                  >
                    <IconInfoCircle size={14} aria-hidden />
                  </UnstyledButton>
                </Popover.Target>
                <Popover.Dropdown>
                  <Text size="xs">{stat.note}</Text>
                </Popover.Dropdown>
              </Popover>
            )}
          </dt>
          <dd className={classes.statValue}>
            {stat.value}
            {stat.detail && (
              <span className={classes.statDetail}>{stat.detail}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export { XboxProfileStats };
