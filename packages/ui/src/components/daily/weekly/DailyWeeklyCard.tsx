import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { DailyWeeklyDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import { useDailyStatusLabel } from "#@/components/daily/result/DailyStatusBadge";
import { startedDailyResult } from "#@/components/daily/util/startedDailyResult";
import { DailyHubTile, DailyHubTileAction } from "#@/components/daily/view/DailyHubSection";
import { dailyStatusColor, dailyTextColor } from "#@/components/daily/view/dailyStatusColor";

/**
 * The hub's weekly challenge row, with the player's status: the account's
 * when signed in, else the device's.
 */
const DailyWeeklyCard = ({ weekly }: { weekly: DailyWeeklyDto }) => {
  const { t } = useTranslation();
  const getStatusLabel = useDailyStatusLabel();
  const userId = useUserId();
  const [local] = useDailyLocalResults();
  const result = startedDailyResult(userId ? weekly.result : local[weekly.id]);

  return (
    <DailyHubTile
      href={"/daily/weekly"}
      art={"weekly"}
      title={t("daily.weekly.titleNumber", { number: weekly.number })}
      description={t("daily.weekly.resets")}
      aside={
        result ? (
          <Text component={"span"} fz={13} fw={600} c={dailyTextColor(dailyStatusColor(result)!)}>
            {getStatusLabel(undefined, result)}
          </Text>
        ) : (
          <DailyHubTileAction>{t("daily.hub.play")}</DailyHubTileAction>
        )
      }
    />
  );
};

export { DailyWeeklyCard };
