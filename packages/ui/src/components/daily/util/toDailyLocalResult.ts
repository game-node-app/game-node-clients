import type { WordSearchDifficulty } from "#@/components/daily/util/wordSearchTime";
import type { DailyPlayResponseDto } from "@repo/wrapper/server";

export type DailyPuzzleKind = "daily" | "weekly";

/** A guest's play of one word search difficulty. */
export interface DailyLocalLevel {
  paths: number[][];
  startedAt: string;
  status: DailyPlayResponseDto.status;
  attempts: number;
  finishedAt: string | null;
}

/** The difficulties played on a device, including saves from before there were several. */
export const dailyLocalLevels = (
  result: DailyLocalResult | undefined,
): NonNullable<DailyLocalResult["levels"]> => {
  if (result?.levels) return result.levels;
  if (!result?.difficulty || !result.startedAt) return {};
  return {
    [result.difficulty]: {
      paths: result.paths ?? [],
      startedAt: result.startedAt,
      status: result.status,
      attempts: result.attempts,
      finishedAt: result.finishedAt,
    },
  };
};

/** A guest's play, kept on the device since the server saves nothing for guests. */
export interface DailyLocalResult {
  puzzleId: number;
  mode: DailyPlayResponseDto.mode;
  number: number;
  date: string;
  guesses: (number | null)[];
  hintAt: number | null;
  status: DailyPlayResponseDto.status;
  attempts: number;
  finishedAt: string | null;
  /** Feedback results, for the share text. */
  results: string[];
  /** Word search only: found cell paths and when the clock started. */
  paths?: number[][];
  difficulty?: WordSearchDifficulty;
  startedAt?: string;
  /** Word search only: each difficulty played; the fields above mirror one. */
  levels?: Partial<Record<WordSearchDifficulty, DailyLocalLevel>>;
  /** Missing on entries saved before weekly challenges existed: those are daily. */
  kind?: DailyPuzzleKind;
}

/** Weekly plays never count in daily stats, streaks or the archive. */
export const isDailyLocalResult = (result: DailyLocalResult | undefined) =>
  result != undefined && result.kind !== "weekly";

/** The device's daily-only results. */
export const dailyLocalResults = (results: Record<number, DailyLocalResult>) =>
  Object.values(results).filter(isDailyLocalResult);

export function toDailyLocalResult(
  response: DailyPlayResponseDto,
  previous?: DailyLocalResult,
  kind: DailyPuzzleKind = "daily",
): DailyLocalResult {
  const finished = response.status !== "in_progress";
  return {
    puzzleId: response.puzzleId,
    mode: response.mode,
    number: response.number,
    date: response.date,
    guesses: response.feedback.map((feedback) => feedback.gameId),
    hintAt: response.hintAt,
    status: response.status,
    attempts: response.attempts,
    // Replaying a finished puzzle keeps its first finish time, which drives the streaks.
    finishedAt: finished
      ? (previous?.finishedAt ?? new Date().toISOString())
      : null,
    results: response.feedback.map((feedback) => feedback.result),
    kind,
  };
}
