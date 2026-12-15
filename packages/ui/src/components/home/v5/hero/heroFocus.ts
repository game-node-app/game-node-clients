import type { UserPlaytime } from "@repo/wrapper/server";

/** Where the game shown by the hero came from. */
export type HomeV5HeroFocusSource = "playtime" | "library" | "trending";

/** The little of a playtime row the focus pick needs. */
export interface HomeV5HeroPlaytimeCandidate {
  gameId: number;
  lastPlayedDate?: string | null;
  totalPlaytimeSeconds?: number;
  updatedAt?: string;
}

export interface PickHomeV5HeroFocusInput {
  /** Playtime rows of the viewer (any order; the newest `lastPlayedDate` wins). */
  playtimes?: readonly HomeV5HeroPlaytimeCandidate[] | null;
  /** Library game with status `playing`, updated last (fallback 2). */
  libraryPlayingGameId?: number | null;
  /** First trending game (fallback 3). */
  trendingGameId?: number | null;
}

export interface HomeV5HeroFocusPick {
  gameId?: number;
  source?: HomeV5HeroFocusSource;
}

/**
 * Focus game of the signed-in hero, in the annotated order:
 * 1) the game with the most recent `lastPlayedDate`;
 * 2) without playtime, the library game with status `playing` updated last;
 * 3) otherwise the first trending game.
 */
export function pickHomeV5HeroFocus({
  playtimes,
  libraryPlayingGameId,
  trendingGameId,
}: PickHomeV5HeroFocusInput): HomeV5HeroFocusPick {
  const latestPlayed = [...(playtimes ?? [])]
    .filter((playtime) => !!playtime.lastPlayedDate)
    .sort((a, b) =>
      String(b.lastPlayedDate).localeCompare(String(a.lastPlayedDate)),
    )[0];

  if (latestPlayed) {
    return { gameId: latestPlayed.gameId, source: "playtime" };
  }

  if (libraryPlayingGameId != null) {
    return { gameId: libraryPlayingGameId, source: "library" };
  }

  if (trendingGameId != null) {
    return { gameId: trendingGameId, source: "trending" };
  }

  return {};
}

/**
 * Row ids of the hero: recently played games in the API order (already
 * `lastPlayedDate DESC`), deduplicated; the trending rail when the viewer has
 * no playtime at all.
 */
export function getHomeV5HeroRowGameIds(
  playtimeGameIds: readonly number[] | undefined,
  trendingGameIds: readonly number[] | undefined,
): number[] {
  const recent = [...new Set(playtimeGameIds ?? [])];
  return recent.length > 0 ? recent : [...(trendingGameIds ?? [])];
}

/** Total seconds across every platform and source of the focused game. */
export function getTotalPlaytimeSeconds(
  playtimes: readonly Pick<UserPlaytime, "totalPlaytimeSeconds">[] | undefined,
): number {
  return (playtimes ?? []).reduce(
    (total, playtime) => total + (playtime.totalPlaytimeSeconds ?? 0),
    0,
  );
}

/** Whole hours of the focused game ("62 h"), `null` when nothing was played. */
export function getHomeV5HeroPlaytimeHours(
  playtimes: readonly Pick<UserPlaytime, "totalPlaytimeSeconds">[] | undefined,
): number | null {
  const total = getTotalPlaytimeSeconds(playtimes);
  return total > 0 ? Math.max(1, Math.round(total / 3600)) : null;
}

/**
 * The playtime row whose source represents the game: the latest session, then
 * the most recently updated row. Its source drives the sync state and its
 * platform is the one named in the meta line.
 */
export function pickPrimaryPlaytime<
  T extends Pick<UserPlaytime, "lastPlayedDate" | "updatedAt" | "platformId">,
>(playtimes: readonly T[] | undefined): T | undefined {
  return [...(playtimes ?? [])].sort((a, b) => {
    const played = String(b.lastPlayedDate ?? "").localeCompare(
      String(a.lastPlayedDate ?? ""),
    );
    if (played !== 0) return played;
    return String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? ""));
  })[0];
}

/** Latest `lastPlayedDate` among the game's playtime rows. */
export function getLatestLastPlayedDate(
  playtimes: readonly Pick<UserPlaytime, "lastPlayedDate">[] | undefined,
): string | null {
  return (
    (playtimes ?? [])
      .map((playtime) => playtime.lastPlayedDate)
      .filter((date): date is string => !!date)
      .sort((a, b) => b.localeCompare(a))[0] ?? null
  );
}
