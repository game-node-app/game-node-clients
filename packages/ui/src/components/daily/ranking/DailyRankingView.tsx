import { useState } from "react";
import { Button, Skeleton, Text, Title, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import {
  IconBookmark,
  IconChevronDown,
  IconChevronLeft,
  IconClock,
  IconHelpCircle,
} from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { DailyRankingFilters } from "#@/components/daily/ranking/DailyRankingFilters";
import {
  DailyRankingHeader,
  DailyRankingRow,
} from "#@/components/daily/ranking/DailyRankingRow";
import { DailyRankingScoringModal } from "#@/components/daily/ranking/DailyRankingScoring";
import { DailyRankingSignInCard } from "#@/components/daily/ranking/DailyRankingSignInCard";
import { DailyRankingStanding } from "#@/components/daily/ranking/DailyRankingStanding";
import { formatDailyCount } from "#@/components/daily/ranking/rankingFormat";
import { useDailyRemaining } from "#@/components/daily/ranking/useDailyRemaining";
import {
  type DailyRankingQuery as Filters,
  type DailyRankingPeriod,
  useInfiniteDailyRanking,
} from "#@/components/daily/ranking/useInfiniteDailyRanking";
import { DailyErrorState } from "#@/components/daily/view/DailyErrorState";
import {
  DAILY_MODES,
  type DailyMode,
} from "#@/components/daily/util/dailyModes";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

const RANKING_HREF = "/daily/ranking";

interface Props {
  /** Initial filters, e.g. from the page URL. */
  initialFilters?: Partial<Filters>;
  /**
   * False where the app draws its own title bar (mobile); the view then
   * leaves out the back link, title and countdown.
   */
  withHeader?: boolean;
}

const EndsIn = ({
  endsAt,
  period,
}: {
  endsAt: string | null | undefined;
  period: DailyRankingPeriod;
}) => {
  const { t } = useTranslation();
  const time = useDailyRemaining(endsAt);
  if (!time || period === "all") return null;

  return (
    <span className={"inline-flex items-center gap-1.5 font-semibold"}>
      <IconClock size={14} aria-hidden />
      {t(`daily.ranking.endsIn.${period}`, { time })}
    </span>
  );
};

/** Below this many players the list says so and asks for more. */
const FEW_PLAYERS = 3;

/**
 * The full Daily ranking: filters, the viewer's standing, one list with paging
 * and the viewer's pinned row. The scoring rules open in a modal.
 */
const DailyRankingView = ({ initialFilters, withHeader = true }: Props) => {
  const { t, i18n } = useTranslation();
  const language = i18n?.language ?? "en";
  const userId = useUserId();
  const [scoringOpened, scoring] = useDisclosure(false);
  const [state, setFilters] = useState<Filters>({
    period: initialFilters?.period ?? "week",
    mode: initialFilters?.mode ?? null,
    scope: initialFilters?.scope ?? "all",
  });
  // Signing out drops back to everyone: "people I follow" needs a session.
  const filters: Filters = userId ? state : { ...state, scope: "all" };
  const query = useInfiniteDailyRanking(filters);

  const pages = query.data?.pages ?? [];
  const first = pages[0];
  const rows = pages.flatMap((page) => page.data);
  const loadedCount = rows.length;
  const viewer = first?.viewer ?? null;
  const totalPlayers = first?.totalPlayers ?? 0;
  const pinViewer = viewer != null && viewer.position > loadedCount;
  // Leaders among the players on screen, for the points bar and mode highlights.
  const leaderPoints = Math.max(0, ...rows.map((row) => row.points));
  const bestModePoints = Object.fromEntries(
    DAILY_MODES.map((dailyMode) => [
      dailyMode,
      Math.max(
        0,
        ...rows.map(
          (row) =>
            (row.modePoints as Partial<Record<DailyMode, number>> | undefined)?.[
              dailyMode
            ] ?? 0,
        ),
      ),
    ]),
  );

  const modeName = (mode: DailyMode) => t(`daily.modes.${mode}.name`);
  const subtitle = filters.mode
    ? t("daily.ranking.subtitleMode", {
        mode: modeName(filters.mode),
        period: t(`daily.ranking.periodPhrase.${filters.period}`),
      })
    : t("daily.ranking.subtitleOverall");

  const header = withHeader && (
    <header className={"flex flex-col gap-1"}>
      <Link
        href={"/daily"}
        className={
          "inline-flex items-center gap-1 self-start text-[13px] font-semibold text-brand-5 no-underline"
        }
      >
        <IconChevronLeft size={14} aria-hidden />
        Daily
      </Link>
      <div className={"flex flex-wrap items-center justify-between gap-2"}>
        <Title
          order={1}
          className={"text-[24px] leading-tight @[900px]/page:text-[34px]"}
        >
          {t("daily.ranking.title")}
        </Title>
        <UnstyledButton
          onClick={scoring.open}
          className={"flex items-center gap-1.5 text-subtle"}
        >
          <IconHelpCircle size={16} aria-hidden />
          <Text component={"span"} fz={13} fw={600}>
            {t("daily.ranking.scoring.title")}
          </Text>
        </UnstyledButton>
      </div>
      <div
        className={
          "flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-subtle"
        }
      >
        <span>{subtitle}</span>
        <EndsIn endsAt={first?.endsAt} period={filters.period} />
      </div>
    </header>
  );

  const signedOutCard = !userId && (
    <div className={"sticky bottom-0 z-10 pb-2"}>
      <DailyRankingSignInCard redirectTo={RANKING_HREF} />
    </div>
  );

  const pinnedRow = pinViewer && viewer && (
    <div
      className={cn(
        "sticky bottom-0 z-10 -mx-4 border-0 border-t border-solid border-line bg-nav-canvas px-3 py-2.5",
        "@[720px]:mx-0 @[720px]:rounded-[14px] @[720px]:border @[720px]:border-brand-5 @[720px]:px-2 @[720px]:py-3 @[720px]:shadow-[0_-8px_12px_rgba(0,0,0,0.6)]",
      )}
    >
      <span
        className={
          "hidden items-center gap-1.5 px-2 pb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-brand-5 @[720px]:flex"
        }
      >
        <IconBookmark size={14} aria-hidden />
        {t("daily.ranking.yourPosition")}
      </span>
      <DailyRankingRow
        row={viewer}
        mode={filters.mode}
        isViewer
        leaderPoints={leaderPoints}
        bestModePoints={bestModePoints}
      />
    </div>
  );

  let main;
  if (query.isError) {
    main = (
      <DailyErrorState
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
        backHref={"/daily"}
        backLabel={t("daily.result.backToHub")}
      />
    );
  } else if (!first) {
    main = (
      <div className={"flex flex-col gap-4"}>
        <Skeleton h={76} radius={14} />
        <Skeleton h={360} radius={14} />
      </div>
    );
  } else {
    main = (
      <>
        {userId && (
          <DailyRankingStanding
            viewer={viewer}
            rows={rows}
            pointsToTop100={first.pointsToTop100}
          />
        )}
        <div
          className={
            "flex flex-col gap-1.5 @[720px]:gap-1 @[720px]:rounded-[14px] @[720px]:border @[720px]:border-solid @[720px]:border-line @[720px]:bg-paper-7 @[720px]:p-2"
          }
        >
          <DailyRankingHeader mode={filters.mode} />
          {rows.map((row) => (
            <DailyRankingRow
              key={row.userId}
              row={row}
              mode={filters.mode}
              isViewer={!pinViewer && row.userId === viewer?.userId}
              leaderPoints={leaderPoints}
              bestModePoints={bestModePoints}
            />
          ))}
          {totalPlayers <= FEW_PLAYERS && (
            <Text
              fz={13}
              c={"var(--gn-text-faint)"}
              ta={"center"}
              className={"py-3"}
            >
              {totalPlayers === 0
                ? t("daily.ranking.few.none")
                : t(
                    totalPlayers === 1
                      ? "daily.ranking.few.one"
                      : "daily.ranking.few.many",
                    { count: totalPlayers },
                  )}
            </Text>
          )}
        </div>
        {totalPlayers > FEW_PLAYERS && (
          <div className={"flex flex-col items-center gap-2"}>
            {query.hasNextPage && (
              <Button
                variant={"default"}
                radius={8}
                h={44}
                px={16}
                fz={14}
                loading={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
                leftSection={<IconChevronDown size={16} />}
                className={"w-full !border-0 !bg-nav-raised @[720px]:w-auto"}
              >
                {t("daily.ranking.loadMore")}
              </Button>
            )}
            <Text fz={12} className={"hidden text-faint @[720px]:block"}>
              {t("daily.ranking.showing", {
                from: 1,
                to: formatDailyCount(loadedCount, language),
                total: formatDailyCount(totalPlayers, language),
              })}
            </Text>
          </div>
        )}
        {pinnedRow}
        {signedOutCard}
      </>
    );
  }

  return (
    <div
      className={
        "@container/page mx-auto mb-8 flex w-full max-w-[940px] flex-col gap-5 pt-2 sm:pt-6"
      }
    >
      {header}
      <DailyRankingFilters
        filters={filters}
        onChange={setFilters}
        signedIn={!!userId}
      />
      <div className={"@container flex min-w-0 flex-col gap-4"}>{main}</div>
      <DailyRankingScoringModal
        opened={scoringOpened}
        onClose={scoring.close}
      />
    </div>
  );
};

export { DailyRankingView };
