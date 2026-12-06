import type { CollectionEntryListItemDto, Game } from "@repo/wrapper/server";

/**
 * Formatting helpers shared by the table, the mobile list and the game panel.
 * They never translate: labels come from the components through
 * `useTranslation`, these only format numbers and dates.
 */

/** Entry page shared by web and mobile (`/library/:userId/collection/entry/:id`). */
export function getLibraryEntryHref(
  entry: Pick<CollectionEntryListItemDto, "id" | "libraryUserId">,
): string {
  return `/library/${entry.libraryUserId}/collection/entry/${entry.id}`;
}

/** First-release year of a game, when the date is valid. */
export function getLibraryGameYear(
  game: Pick<Game, "firstReleaseDate"> | undefined | null,
) {
  if (!game?.firstReleaseDate) return undefined;
  const date = new Date(game.firstReleaseDate);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.getUTCFullYear();
}

/** Developer credited first in the game's involved companies. */
export function getLibraryGameDeveloper(
  game: Pick<Game, "involvedCompanies"> | undefined | null,
) {
  return game?.involvedCompanies?.find((company) => company.developer)?.company
    ?.name;
}

/** First genre of the game, used by the table subtitle and the panel. */
export function getLibraryGameGenre(
  game: Pick<Game, "genres"> | undefined | null,
) {
  return game?.genres?.[0]?.name;
}

/**
 * Rounded hours of the synced playtime (`142 h`). `undefined` means the entry
 * has no synced playtime and the caller omits the playtime from the line.
 */
export function getLibraryPlaytimeHours(seconds: number | undefined | null) {
  if (seconds == null || seconds <= 0) return undefined;
  return Math.max(1, Math.round(seconds / 3600));
}

function readDateParts(
  value: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  const parts = new Intl.DateTimeFormat(locale, options).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  return {
    day: read("day"),
    month: read("month"),
    year: read("year"),
  };
}

function normalizeMonth(month: string) {
  return month.replace(/\./g, "").trim();
}

function isPortuguese(locale: string) {
  return locale.toLowerCase().startsWith("pt");
}

/**
 * Short date used by the table and the panel: `12 mar 2026` in pt-BR and
 * `Mar 12, 2026` in en (lower-case month in Portuguese, as in the Figma).
 */
export function formatLibraryDate(
  value: string | null | undefined,
  locale: string,
): string | undefined {
  if (!value) return undefined;
  const parts = readDateParts(value, locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  if (!parts?.day || !parts.month || !parts.year) return undefined;

  if (isPortuguese(locale)) {
    return `${parts.day} ${normalizeMonth(parts.month).toLowerCase()} ${parts.year}`;
  }
  return `${normalizeMonth(parts.month)} ${parts.day}, ${parts.year}`;
}

/** Month and year used by the mobile list: `jan 2026` / `Jan 2026`. */
export function formatLibraryMonthYear(
  value: string | null | undefined,
  locale: string,
): string | undefined {
  if (!value) return undefined;
  const parts = readDateParts(value, locale, {
    month: "short",
    year: "numeric",
  });
  if (!parts?.month || !parts.year) return undefined;

  const month = isPortuguese(locale)
    ? normalizeMonth(parts.month).toLowerCase()
    : normalizeMonth(parts.month);
  return `${month} ${parts.year}`;
}
