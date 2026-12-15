import dayjs, { type Dayjs } from "dayjs";
import type { Game } from "@repo/wrapper/server";

/** Maximum items shown by "Lançamentos da semana" (Figma). */
export const HOME_V5_RELEASES_LIMIT = 3;

export interface HomeV5WeekRelease {
  dateKey: string;
  game: Game;
}

/**
 * Releases of the current week from `gamesByDay` (today through the end of
 * the week), sorted by date and capped to `limit`. Days before today are
 * ignored: the calendar hook only returns upcoming games.
 */
export function getHomeV5WeekReleases(
  gamesByDay: ReadonlyMap<string, readonly Game[]>,
  options: { today?: Dayjs; limit?: number } = {},
): HomeV5WeekRelease[] {
  const { today = dayjs(), limit = HOME_V5_RELEASES_LIMIT } = options;
  if (!Number.isFinite(limit) || limit <= 0) return [];

  const start = today.startOf("day");
  const end = today.endOf("week").startOf("day");
  const releases: HomeV5WeekRelease[] = [];

  for (
    let day = start;
    !day.isAfter(end, "day") && releases.length < limit;
    day = day.add(1, "day")
  ) {
    const dateKey = day.format("YYYY-MM-DD");
    const games = gamesByDay.get(dateKey) ?? [];
    for (const game of games) {
      if (releases.length >= limit) break;
      releases.push({ dateKey, game });
    }
  }

  return releases;
}

/** Locale used by the release date block ("dez" / "Dec"). */
export function getHomeV5RailsLocale(language: string | undefined): string {
  return language?.toLowerCase().startsWith("pt") ? "pt-BR" : "en";
}

/** Short lowercase month of the date block ("dez"; period removed). */
export function formatHomeV5ReleaseMonth(
  dateKey: string,
  language: string | undefined,
): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(getHomeV5RailsLocale(language), {
    month: "short",
    timeZone: "UTC",
  })
    .format(date)
    .replace(/\.$/, "");
}

/** Day number of the date block. */
export function getHomeV5ReleaseDay(dateKey: string): number {
  const day = Number(dateKey.slice(8, 10));
  return Number.isFinite(day) ? day : 0;
}

/** Platform abbreviations of the release row ("PC, PS5, Series X|S"). */
export function formatHomeV5ReleasePlatforms(game: Game): string {
  return (game.platforms ?? [])
    .map((platform) => platform.abbreviation)
    .filter(Boolean)
    .join(", ");
}
