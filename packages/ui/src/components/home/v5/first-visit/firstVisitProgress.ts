import { ONBOARDING_FAVORITE_LIMIT } from "#@/components/onboarding/constants";

export interface FirstVisitProgress {
  /** Games in the shelf, capped at the goal. */
  marked: number;
  total: number;
  /** One entry per step of the segment bar: true when filled. */
  segments: boolean[];
}

/**
 * Progress of "Comece sua estante": counts the whole shelf (imported games
 * included), capped at the 5-game goal of the segment bar.
 */
export function firstVisitProgress(
  libraryTotal: number | undefined,
): FirstVisitProgress {
  const total = ONBOARDING_FAVORITE_LIMIT;
  const marked = Math.min(Math.max(Math.trunc(libraryTotal ?? 0), 0), total);

  return {
    marked,
    total,
    segments: Array.from({ length: total }, (_, index) => index < marked),
  };
}
