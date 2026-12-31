import type { ReactNode } from "react";
import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { DailyRankingRowDto } from "@repo/wrapper/server";
import { DailyRankingFlame } from "#@/components/daily/ranking/DailyRankingFlame";
import {
  DailyRankingMedal,
  isMedalPosition,
  medalTint,
} from "#@/components/daily/ranking/DailyRankingMedal";
import {
  DailyRankingAvatar,
  DailyRankingChange,
  DailyRankingName,
} from "#@/components/daily/ranking/DailyRankingParts";
import {
  formatDailyCount,
  formatDailyPoints,
} from "#@/components/daily/ranking/rankingFormat";
import {
  DAILY_MODE_ICONS,
  DAILY_MODES,
  type DailyMode,
} from "#@/components/daily/util/dailyModes";
import { formatDailyTime, isWordSearchMode } from "#@/components/daily/util/wordSearchTime";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

/**
 * Shared column template of the header and rows, by ranking mode (null = overall).
 * Rows switch to it once the table container is wide enough (`@[720px]`).
 */
export const DAILY_RANKING_COLUMNS = {
  overall: "@[720px]:grid-cols-[64px_minmax(0,1fr)_96px_250px_90px_70px]",
  mode: "@[720px]:grid-cols-[64px_minmax(0,1fr)_80px_90px_100px_100px_70px]",
} as const;

const MUTED = "text-faint";

const Dash = () => <span className={MUTED}>–</span>;

const Streak = ({
  value,
  phase,
}: {
  value: number | undefined;
  phase: number;
}) => (
  <span className={"inline-flex items-center justify-end gap-1"}>
    <DailyRankingFlame streak={value} phase={phase} />
    <Text component={"span"} fz={13} fw={600} c="var(--gn-text)">
      {value ?? "–"}
    </Text>
  </span>
);

interface Props {
  row: DailyRankingRowDto;
  /** The response's mode: null is the overall ranking. */
  mode: DailyMode | null;
  isViewer?: boolean;
  /** Highest points in the list; draws each row's distance to it. */
  leaderPoints?: number;
  /** Highest points per mode in the list, highlighted where matched. */
  bestModePoints?: Partial<Record<DailyMode, number>>;
}

/**
 * One ranking line: a table row when the table is wide, a card otherwise
 * (frame 5051:13889). The name links to the profile.
 */
const DailyRankingRow = ({
  row,
  mode,
  isViewer,
  leaderPoints,
  bestModePoints,
}: Props) => {
  const { t, i18n } = useTranslation();
  const language = i18n?.language ?? "en";
  const points = (value: number | null | undefined) =>
    value == undefined ? <Dash /> : formatDailyPoints(value, language);
  const winRate = `${formatDailyPoints(row.winRate, language)}%`;
  const streak = mode ? row.bestStreak : row.currentStreak;
  const modePoints = (row.modePoints ?? {}) as Partial<
    Record<DailyMode, number>
  >;
  // A medal is earned: a top place without points stays a plain number.
  const medal = isMedalPosition(row.position, row.points)
    ? row.position
    : undefined;

  const position = (
    <span className={"flex items-center gap-1.5"}>
      {medal ? (
        <DailyRankingMedal position={medal} />
      ) : (
        <Text
          component={"span"}
          fw={700}
          className={"text-[14px] text-foreground @[720px]:text-[15px]"}
        >
          #{row.position}
        </Text>
      )}
      <DailyRankingChange value={row.positionChange} />
    </span>
  );

  const name = (
    <Link
      href={`/profile/${row.userId}`}
      className={"flex min-w-0 items-center gap-2.5 text-inherit no-underline"}
    >
      <DailyRankingAvatar
        userId={row.userId}
        username={row.username}
        avatar={row.avatar}
        size={32}
        className={
          "!h-[30px] !w-[30px] !min-w-[30px] @[720px]:!h-8 @[720px]:!w-8 @[720px]:!min-w-8"
        }
      />
      <span className={"flex min-w-0 flex-col"}>
        <DailyRankingName
          username={row.username}
          supporterBadge={row.supporterBadge}
          isViewer={isViewer}
        />
        {/* Card layout only: the streak and win rate under the name. */}
        <span
          className={cn(
            "flex items-center gap-1 text-[12px] @[720px]:hidden",
            MUTED,
          )}
        >
          <DailyRankingFlame streak={streak} phase={row.position} />
          {t(streak === 1 ? "daily.ranking.daysOne" : "daily.ranking.days", {
            count: streak ?? 0,
          })}
          {" · "}
          {winRate}
        </span>
      </span>
    </Link>
  );

  const cells: ReactNode[] = mode
    ? [
        <Text
          key={"wins"}
          component={"span"}
          fz={13}
          fw={500}
          c={"var(--gn-text-subtle)"}
        >
          {row.wins == undefined ? (
            <Dash />
          ) : (
            formatDailyCount(row.wins, language)
          )}
        </Text>,
        <Text
          key={"avg"}
          component={"span"}
          fz={13}
          fw={500}
          c={"var(--gn-text-subtle)"}
        >
          {isWordSearchMode(mode) && row.averageAttempts != undefined
            ? formatDailyTime(row.averageAttempts)
            : points(row.averageAttempts)}
        </Text>,
        <Streak key={"streak"} value={streak} phase={row.position} />,
      ]
    : [
        <span
          key={"modes"}
          className={"flex items-center justify-center gap-2.5"}
          aria-label={t("daily.ranking.columns.byMode")}
        >
          {DAILY_MODES.map((dailyMode) => {
            const Icon = DAILY_MODE_ICONS[dailyMode];
            const value = modePoints[dailyMode];
            const best = !!value && value === bestModePoints?.[dailyMode];
            return (
              <span
                key={dailyMode}
                className={"inline-flex items-center gap-1"}
                title={t(`daily.modes.${dailyMode}.name`)}
                data-best={best || undefined}
              >
                <Icon
                  size={13}
                  className={
                    best ? "text-brand-5" : value ? "text-subtle" : MUTED
                  }
                  aria-hidden
                />
                <Text
                  component={"span"}
                  fz={12}
                  fw={600}
                  className={
                    best ? "text-brand-5" : value ? "text-foreground" : MUTED
                  }
                >
                  {value == undefined
                    ? "–"
                    : formatDailyPoints(value, language)}
                </Text>
              </span>
            );
          })}
        </span>,
        <Streak key={"streak"} value={streak} phase={row.position} />,
      ];

  return (
    <div
      data-viewer={isViewer || undefined}
      className={cn(
        // Card layout
        "flex items-center gap-2.5 rounded-[10px] bg-paper-8 px-3 py-2.5",
        // Table layout
        "@[720px]:grid @[720px]:gap-3 @[720px]:bg-transparent @[720px]:px-4",
        mode ? DAILY_RANKING_COLUMNS.mode : DAILY_RANKING_COLUMNS.overall,
        isViewer &&
          "border border-solid border-brand-5 !bg-nav-accent-subtle @[720px]:py-[13px]",
        !isViewer && "border border-solid border-transparent @[720px]:py-2.5",
      )}
      style={medal ? { backgroundImage: medalTint(medal) } : undefined}
    >
      <span className={"w-[66px] shrink-0 @[720px]:w-auto"}>{position}</span>
      <span className={"min-w-0 flex-1"}>{name}</span>
      <span className={"flex shrink-0 flex-col items-end gap-1"}>
        <Text component={"span"} fz={15} fw={700} c="var(--gn-text)">
          {formatDailyPoints(row.points, language)}
        </Text>
        {!!leaderPoints && row.points > 0 && (
          <span
            aria-hidden
            data-points-bar
            className={"hidden h-[3px] rounded-full bg-brand-5 @[720px]:block"}
            style={{
              width: `${Math.min(100, (row.points / leaderPoints) * 100)}%`,
            }}
          />
        )}
      </span>
      {cells.map((cell, index) => (
        <span
          key={index}
          className={cn(
            "hidden @[720px]:block",
            !mode && index === 0 ? "text-center" : "text-right",
          )}
        >
          {cell}
        </span>
      ))}
      <Text
        component={"span"}
        fz={13}
        fw={500}
        c={"var(--gn-text-subtle)"}
        className={"hidden text-right @[720px]:block"}
      >
        {winRate}
      </Text>
    </div>
  );
};

type Column =
  | "position"
  | "player"
  | "points"
  | "byMode"
  | "streak"
  | "wins"
  | "averageAttempts"
  | "bestStreak"
  | "winRate";

/** Column titles for the table layout; hidden while rows are cards. */
const DailyRankingHeader = ({ mode }: { mode: DailyMode | null }) => {
  const { t } = useTranslation();
  const labels: Column[] = mode
    ? [
        "position",
        "player",
        "points",
        "wins",
        "averageAttempts",
        "bestStreak",
        "winRate",
      ]
    : ["position", "player", "points", "byMode", "streak", "winRate"];

  return (
    <div
      className={cn(
        "hidden gap-3 px-4 py-1.5 @[720px]:grid",
        mode ? DAILY_RANKING_COLUMNS.mode : DAILY_RANKING_COLUMNS.overall,
      )}
    >
      {labels.map((label, index) => (
        <Text
          key={label}
          component={"span"}
          fz={11}
          fw={600}
          tt={"uppercase"}
          lts={"0.06em"}
          className={cn(
            MUTED,
            index > 1 && "text-right",
            label === "byMode" && "text-center",
          )}
        >
          {t(
            `daily.ranking.columns.${label === "averageAttempts" && isWordSearchMode(mode ?? undefined) ? "averageTime" : label}`,
          )}
        </Text>
      ))}
    </div>
  );
};

export { DailyRankingRow, DailyRankingHeader };
