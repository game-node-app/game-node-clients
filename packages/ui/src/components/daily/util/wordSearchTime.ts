/** Word search is scored by time: its `attempts` hold seconds once solved. */
export const isWordSearchMode = (mode?: string) => mode === "word-search";

/** Seconds ceilings of the 6..2 point tiers; slower earns 1. Mirrors the server. */
export const WORD_SEARCH_TIME_BRACKETS = [60, 90, 120, 180, 300];

/** 1 (fastest) to 6, the word search counterpart of "attempts used". */
export const wordSearchTimeBucket = (seconds: number) => {
  const index = WORD_SEARCH_TIME_BRACKETS.findIndex((max) => seconds <= max);
  return (index === -1 ? WORD_SEARCH_TIME_BRACKETS.length : index) + 1;
};

/** "m:ss". */
export const formatDailyTime = (seconds: number) => {
  const total = Math.max(Math.round(seconds), 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export type WordSearchDifficulty = "easy" | "medium" | "hard";

/**
 * Mirrors the server: words on each board, how many of them (the last of the
 * list) show only their length, and the points it takes off the time score.
 */
export const WORD_SEARCH_LEVELS: Record<
  WordSearchDifficulty,
  { size: number; words: number; hidden: number; penalty: number }
> = {
  easy: { size: 7, words: 5, hidden: 0, penalty: 2 },
  medium: { size: 8, words: 6, hidden: 3, penalty: 1 },
  hard: { size: 8, words: 6, hidden: 6, penalty: 0 },
};

export const WORD_SEARCH_DIFFICULTIES = Object.keys(
  WORD_SEARCH_LEVELS,
) as WordSearchDifficulty[];
