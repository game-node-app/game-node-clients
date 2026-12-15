import { Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import { DailyRankingAvatar } from "#@/components/daily/ranking/DailyRankingParts";
import { formatDailyPoints } from "#@/components/daily/ranking/rankingFormat";
import { useDailyRanking } from "#@/components/daily/ranking/useDailyRanking";
import { toSaoPauloDate } from "#@/components/daily/util/computeDailyStats";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";
import {
  getDailyRankingVacantPosition,
  hasPlayedDailyToday,
} from "./rankingModel";

export interface HomeV5DailyRankingProps {
  layout?: "web" | "mobile";
}

const RANKING_HREF = "/daily/ranking?period=week";

const HomeV5DailyRanking = ({ layout = "mobile" }: HomeV5DailyRankingProps) => {
  const { t, i18n } = useTranslation();
  const language = i18n?.language ?? "en";
  const userId = useUserId();
  const query = useDailyRanking({ period: "week", limit: 3 });
  const [local] = useDailyLocalResults();

  // The side-column ranking is visitor-only on Home.
  if (userId) return null;

  const today = toSaoPauloDate(new Date());
  const playedToday = hasPlayedDailyToday(local, today);
  const rows = query.data?.data ?? [];
  const vacantPosition = getDailyRankingVacantPosition(
    query.data?.totalPlayers,
  );

  return (
    <div
      className={cn(
        "flex flex-col items-start gap-[14px]",
        layout === "web" ? "w-[336px] max-w-full" : "w-full",
      )}
    >
      <div className="h-px w-full shrink-0 bg-line" />

      <div className="flex w-full items-center justify-between gap-2 overflow-hidden leading-[1.4] whitespace-nowrap">
        <p className="shrink-0 text-[15px] font-semibold text-foreground">
          {t("daily.ranking.title")}
        </p>
        <Link
          href={RANKING_HREF}
          className="shrink-0 text-[12px] font-medium text-subtle no-underline"
        >
          {t("home.v5.daily.ranking.thisWeek")}
        </Link>
      </div>

      {query.isLoading
        ? [0, 1, 2].map((slot) => (
            <Skeleton key={slot} height={28} radius={8} className="w-full" />
          ))
        : rows.map((row) => (
            <div key={row.userId} className="flex w-full items-center gap-3">
              <p className="w-3 shrink-0 text-[14px] font-semibold leading-[1.4] text-subtle">
                {row.position}
              </p>
              <DailyRankingAvatar
                userId={row.userId}
                username={row.username}
                avatar={row.avatar}
                size={28}
              />
              <p className="min-w-0 flex-1 truncate text-[13px] font-medium leading-[1.4] text-foreground">
                {row.username}
              </p>
              <p className="shrink-0 whitespace-nowrap text-[13px] font-medium leading-[1.4] text-subtle">
                {t("daily.ranking.points", {
                  points: formatDailyPoints(row.points, language),
                })}
              </p>
            </div>
          ))}

      <div className="flex w-full items-center gap-3 rounded-lg bg-nav-accent-subtle px-3 py-2.5 leading-[1.4] whitespace-nowrap">
        {vacantPosition != undefined && (
          <p className="shrink-0 text-[14px] font-semibold text-brand-2">
            {vacantPosition}
          </p>
        )}
        <div className="flex min-w-0 flex-col items-start">
          <p className="text-[13px] font-semibold text-foreground">
            {playedToday
              ? t("home.v5.daily.ranking.oneStep")
              : t("daily.ranking.openSpot")}
          </p>
          <p className="text-[12px] text-subtle">
            {playedToday
              ? t("home.v5.daily.ranking.oneStepHint")
              : t("daily.ranking.openSpotHint")}
          </p>
        </div>
      </div>
    </div>
  );
};

export { HomeV5DailyRanking };
