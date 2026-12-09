/**
 * Single-elimination bracket used by the "Duel of 8" step.
 *
 * A full bracket of `n` contenders is `n - 1` matchups (7 for the duel of 8),
 * which is also the number of progress segments. "Neither one" eliminates both
 * games of the current pair; a lone contender left in the round advances with
 * a bye. Everything here is pure so the bracket can be tested without React.
 */

export interface DuelBracket<T> {
  /** Contenders of the current round; the next two are the current pair. */
  pending: T[];
  /** Winners of the matchups already decided in the current round. */
  winners: T[];
  /** Matchups decided so far, including a bye as one. */
  played: number;
  /** Matchups of a full bracket (`contenders - 1`). */
  total: number;
}

export type DuelChoice = "left" | "right" | "skip";

export type DuelStatus<T> =
  | { kind: "playing"; pair: [T, T] }
  | { kind: "winner"; winner: T }
  | { kind: "empty" };

export function createDuelBracket<T>(items: readonly T[]): DuelBracket<T> {
  return normalizeDuel({
    pending: [...items],
    winners: [],
    played: 0,
    total: Math.max(items.length - 1, 0),
  });
}

/**
 * A round with a single contender gives it a bye and starts the next round
 * when the current one is done. Kept idempotent so `chooseDuel` can call it
 * before reading the pair and after applying a choice.
 */
function normalizeDuel<T>(bracket: DuelBracket<T>): DuelBracket<T> {
  let { pending, winners } = bracket;
  const { played, total } = bracket;

  // A bye advances without a matchup, so it does not count against `total`.
  if (pending.length === 1) {
    winners = [...winners, pending[0]];
    pending = [];
  }

  if (pending.length === 0 && winners.length > 1) {
    pending = winners;
    winners = [];
  }

  return { pending, winners, played, total };
}

/** Current pair, the winner, or an empty duel (every contender was skipped). */
export function getDuelStatus<T>(bracket: DuelBracket<T>): DuelStatus<T> {
  if (bracket.pending.length >= 2) {
    return { kind: "playing", pair: [bracket.pending[0], bracket.pending[1]] };
  }

  if (bracket.pending.length === 0 && bracket.winners.length === 1) {
    return { kind: "winner", winner: bracket.winners[0] };
  }

  return { kind: "empty" };
}

/** Applies a pick (left/right advances that game) or a skip (both leave). */
export function chooseDuel<T>(
  bracket: DuelBracket<T>,
  choice: DuelChoice,
): DuelBracket<T> {
  if (bracket.pending.length < 2) {
    return normalizeDuel(bracket);
  }

  const [left, right, ...rest] = bracket.pending;
  const winners =
    choice === "skip"
      ? bracket.winners
      : [...bracket.winners, choice === "left" ? left : right];

  return normalizeDuel({
    pending: rest,
    winners,
    played: bracket.played + 1,
    total: bracket.total,
  });
}

/** 1-based matchup being played, clamped to the bracket size. */
export function getDuelRound<T>(bracket: DuelBracket<T>): number {
  return Math.min(bracket.played + 1, Math.max(bracket.total, 1));
}
