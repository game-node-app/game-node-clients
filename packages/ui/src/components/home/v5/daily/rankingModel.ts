import {
  isDailyLocalResult,
  type DailyLocalResult,
} from "#@/components/daily/util/toDailyLocalResult";

/**
 * Position of the highlighted last row:
 * - 3 players: 4 (the next spot);
 * - more than 3 players: the row has no number;
 * - fewer players: totalPlayers + 1 (1 when nobody scored this week).
 */
export function getDailyRankingVacantPosition(
  totalPlayers: number | undefined,
): number | undefined {
  if (totalPlayers == undefined || Number.isNaN(totalPlayers)) return undefined;
  if (totalPlayers === 3) return 4;
  if (totalPlayers > 3) return undefined;
  return Math.max(totalPlayers, 0) + 1;
}

/** Guest played today: at least one Daily puzzle finished today on this device. */
export function hasPlayedDailyToday(
  results: Record<number, DailyLocalResult>,
  today: string,
): boolean {
  return Object.values(results).some(
    (result) =>
      isDailyLocalResult(result) &&
      result.date === today &&
      result.status !== "in_progress",
  );
}
