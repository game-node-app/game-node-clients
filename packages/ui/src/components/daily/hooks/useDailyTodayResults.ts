import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import { useDailyToday } from "#@/components/daily/hooks/useDailyToday";
import { startedDailyResult } from "#@/components/daily/util/startedDailyResult";
import { isDailyLocalResult } from "#@/components/daily/util/toDailyLocalResult";

/**
 * Today's puzzles with the player's result for each: the account's when signed in, else the device's.
 */
export function useDailyTodayResults() {
  const todayQuery = useDailyToday();
  const [local] = useDailyLocalResults();
  const entries = (todayQuery.data?.puzzles ?? []).map((puzzle) => {
    const result =
      puzzle.result ??
      (isDailyLocalResult(local[puzzle.id]) ? local[puzzle.id] : undefined);
    return {
      puzzle,
      // A running word search counts as started before the first word.
      result:
        puzzle.mode === "word-search" ? result : startedDailyResult(result),
    };
  });

  return { todayQuery, entries };
}
