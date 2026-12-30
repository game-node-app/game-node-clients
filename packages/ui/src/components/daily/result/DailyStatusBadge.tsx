import { Badge } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconPlayerPlay } from "@tabler/icons-react";
import {
  DAILY_RESULT_STYLES,
  DAILY_STATUS_KIND,
} from "#@/components/daily/util/dailyModes";
import {
  formatDailyTime,
  isWordSearchMode,
} from "#@/components/daily/util/wordSearchTime";

interface Props {
  mode?: string;
  result?: { status: string; attempts: number };
}

/** "Not played", "Won in 3", "Solved in 1:42"… */
const useDailyStatusLabel = () => {
  const { t } = useTranslation();

  return (mode?: string, result?: { status: string; attempts: number }) =>
    !result
      ? t("daily.status.notPlayed")
      : result.status === "won"
        ? isWordSearchMode(mode)
          ? t("daily.status.wonTime", {
              time: formatDailyTime(result.attempts),
            })
          : t("daily.status.won", { attempts: result.attempts })
        : result.status === "lost"
          ? t("daily.status.lost")
          : t("daily.status.inProgress");
};

const DailyStatusBadge = ({ mode, result }: Props) => {
  const getStatusLabel = useDailyStatusLabel();
  const { color, icon: ResultIcon } =
    DAILY_RESULT_STYLES[
      (result && DAILY_STATUS_KIND[result.status]) || "skipped"
    ];
  const StatusIcon =
    result?.status === "in_progress" ? IconPlayerPlay : ResultIcon;
  const label = getStatusLabel(mode, result);

  return (
    <Badge
      variant={"light"}
      color={color}
      leftSection={<StatusIcon size={12} />}
    >
      {label}
    </Badge>
  );
};

export { DailyStatusBadge, useDailyStatusLabel };
