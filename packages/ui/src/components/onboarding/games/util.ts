import type { Game } from "@repo/wrapper/server";
import { getGameGenres } from "#@/components/game/util/getGameGenres";
import { getSafeSizedImageUrl } from "#@/components/game/util/getSizedImageUrl";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import type { SearchGame } from "#@/components/game/search/utils/types";
import type {
  OnboardingGameInput,
  OnboardingLibraryStatus,
  OnboardingPick,
} from "../types";

/** Genre share of the picks, shown as "RPG · 40%". */
export interface TasteDnaEntry {
  genre: string;
  percent: number;
}

/** The DNA only says something with a few picks; below this it is hidden. */
export const TASTE_DNA_MIN_PICKS = 3;

/** Shown pills of the DNA box; the rest of the taste is left out. */
export const TASTE_DNA_MAX_GENRES = 4;

/**
 * Genre distribution of the picks, as percentages that always sum to 100.
 *
 * Only the shown genres are counted (the long tail is left out), and the
 * rounding uses the largest remainder so the pills never read 99% or 101%.
 * Returns nothing below {@link TASTE_DNA_MIN_PICKS} picks.
 */
export function computeTasteDna(
  picks: readonly Pick<OnboardingPick, "genres">[],
): TasteDnaEntry[] {
  if (picks.length < TASTE_DNA_MIN_PICKS) return [];

  const counts = new Map<string, number>();

  for (const pick of picks) {
    // A game counts once per genre, even if the catalogue repeats it.
    for (const genre of new Set(pick.genres)) {
      if (!genre) continue;

      counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  }

  if (counts.size === 0) return [];

  const top = [...counts.entries()]
    .sort(
      ([leftGenre, left], [rightGenre, right]) =>
        right - left || leftGenre.localeCompare(rightGenre),
    )
    .slice(0, TASTE_DNA_MAX_GENRES);

  const shownTotal = top.reduce((sum, [, count]) => sum + count, 0);
  const exact = top.map(([, count]) => (count / shownTotal) * 100);
  const percents = exact.map((value) => Math.floor(value));
  let remainder = 100 - percents.reduce((sum, value) => sum + value, 0);

  // Distribute the missing points to the largest fractions, in order.
  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort(
      (left, right) =>
        right.fraction - left.fraction || left.index - right.index,
    );

  for (let offset = 0; remainder > 0; offset += 1, remainder -= 1) {
    percents[byFraction[offset % byFraction.length].index] += 1;
  }

  return top.map(([genre], index) => ({ genre, percent: percents[index] }));
}

function sizedUrl(
  url: string | null | undefined,
  size: ImageSize,
): string | null {
  return getSafeSizedImageUrl(url ?? undefined, size) ?? null;
}

/**
 * A repository game (trending shelf) as a pick candidate. Artworks feed the
 * stage hero, which is why they are requested at a large size.
 */
export function gameToPickInput(game: Game): OnboardingGameInput {
  return {
    id: game.id,
    name: game.name,
    coverUrl: sizedUrl(game.cover?.url, ImageSize.COVER_BIG_2X),
    heroUrl: sizedUrl(game.artworks?.[0]?.url, ImageSize.SCREENSHOT_HUGE),
    genres: getGameGenres(game) ?? [],
  };
}

/** A search hit as a pick candidate. The search API only answers covers. */
export function searchGameToPickInput(game: SearchGame): OnboardingGameInput {
  if (typeof game.id !== "number") {
    throw new Error("Search results without an id cannot be picked.");
  }

  return {
    id: game.id,
    name: game.name ?? "",
    coverUrl: sizedUrl(game.coverUrl, ImageSize.COVER_BIG_2X),
    heroUrl: null,
    genres: getGameGenres(game) ?? [],
  };
}

const LIBRARY_STATUSES: readonly OnboardingLibraryStatus[] = [
  "playing",
  "finished",
  "planned",
  "dropped",
  "ongoing",
];

/** Narrows the generated entry status to the library statuses the flow knows. */
export function toOnboardingLibraryStatus(
  value: unknown,
): OnboardingLibraryStatus | null {
  return LIBRARY_STATUSES.includes(value as OnboardingLibraryStatus)
    ? (value as OnboardingLibraryStatus)
    : null;
}

/**
 * Status shown on a pick badge: the library's own status while the pick is
 * unconfirmed, the pick's status afterwards.
 */
export function getPickStatus(
  pick: Pick<OnboardingPick, "status" | "existing" | "isStatusConfirmed">,
): OnboardingLibraryStatus {
  if (pick.isStatusConfirmed === false && pick.existing) {
    return pick.existing.status;
  }

  return pick.status;
}

export interface GenreChip {
  genre: string;
  count: number;
}

/**
 * Genres of the loaded shelf, most frequent first. Chips come from the games
 * that are actually offered, so pressing one never leads to an empty grid
 * because of a genre the pool does not have.
 */
export function getGenreChips(
  genresOfGames: readonly string[][],
  limit = 6,
): GenreChip[] {
  const counts = new Map<string, number>();

  for (const genres of genresOfGames) {
    for (const genre of new Set(genres)) {
      if (!genre) continue;

      counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort(
      ([leftGenre, left], [rightGenre, right]) =>
        right - left || leftGenre.localeCompare(rightGenre),
    )
    .slice(0, limit)
    .map(([genre, count]) => ({ genre, count }));
}
