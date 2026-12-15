import {
  computeDailyPlayStreak,
  toSaoPauloDate,
} from "#@/components/daily/util/computeDailyStats";
import type { DailyLocalResult } from "#@/components/daily/util/toDailyLocalResult";

/** Title variant of the visitor hero: `idle` until a Daily is finished today. */
export type VisitorDailyOutcome = "idle" | "won" | "lost";

export interface VisitorDailyState {
  outcome: VisitorDailyOutcome;
  /** Days in a row with a finished Daily (won or lost), today included. */
  day: number;
  /** Latest Daily finished today on this device, if any. */
  lastFinished?: DailyLocalResult;
}

const finishedTime = (result: DailyLocalResult) =>
  result.finishedAt ? Date.parse(result.finishedAt) : 0;

/**
 * What the visitor hero and the playable Daily show: the playing state until
 * a puzzle of the day is finished on this device, then the result of the last
 * one finished today.
 */
export function resolveVisitorDailyState(
  results: readonly DailyLocalResult[],
  today: string,
): VisitorDailyState {
  const finishedToday = results.filter(
    ({ date, status }) => date === today && status !== "in_progress",
  );
  const lastFinished = [...finishedToday].sort(
    (a, b) => finishedTime(b) - finishedTime(a),
  )[0];

  return {
    outcome: lastFinished
      ? lastFinished.status === "won"
        ? "won"
        : "lost"
      : "idle",
    day: computeDailyPlayStreak([...results], today),
    lastFinished,
  };
}

export const VISITOR_WEEKDAY_KEYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;

export type VisitorWeekdayKey = (typeof VISITOR_WEEKDAY_KEYS)[number];

export interface VisitorStreakDay {
  /** ISO day, unique key. */
  key: string;
  weekday: VisitorWeekdayKey;
  isToday: boolean;
}

const DAY_MS = 86_400_000;

/** The Monday-to-Sunday week around `today`, as the streak strip draws it. */
export function buildStreakWeek(today: string): VisitorStreakDay[] {
  const base = Date.parse(`${today}T00:00:00Z`);
  // Monday first: getUTCDay() is 0 for Sunday.
  const todayIndex = (new Date(base).getUTCDay() + 6) % 7;

  return VISITOR_WEEKDAY_KEYS.map((weekday, index) => {
    const iso = new Date(base + (index - todayIndex) * DAY_MS)
      .toISOString()
      .slice(0, 10);

    return { key: iso, weekday, isToday: iso === today };
  });
}

/** Today's puzzle day, in the Daily's timezone. */
export const visitorToday = () => toSaoPauloDate(new Date());
