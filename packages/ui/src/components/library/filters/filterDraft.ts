import type { LibraryQuery } from "#@/components/library/state/libraryQuery";
import {
  DEFAULT_LIBRARY_CONTENT_TYPES,
  isDefaultLibraryContentTypes,
  sortLibraryContentTypes,
  type LibraryContentTypeGroup,
} from "#@/components/library/state/contentTypes";
import {
  getLibraryPlaytimePreset,
  type LibraryAddedPreset,
  type LibraryPlaytimePreset,
} from "#@/components/library/state/presets";

/**
 * Pure draft edits of the filters panel. Every group maps its UI controls to
 * one of these functions, so the whole "edit the draft, apply on confirm"
 * flow stays testable without React.
 */

export function toggleListValue<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value];
}

export function toggleStatusFilter(
  query: Pick<LibraryQuery, "status">,
  value: LibraryQuery["status"][number],
): Partial<LibraryQuery> {
  return { status: toggleListValue(query.status, value) };
}

export function togglePlatformFilter(
  query: Pick<LibraryQuery, "platformIds">,
  platformId: number,
): Partial<LibraryQuery> {
  return { platformIds: toggleListValue(query.platformIds, platformId) };
}

export function toggleGenreFilter(
  query: Pick<LibraryQuery, "genreIds">,
  genreId: number,
): Partial<LibraryQuery> {
  return { genreIds: toggleListValue(query.genreIds, genreId) };
}

export function toggleCollectionFilter(
  query: Pick<LibraryQuery, "collectionIds">,
  collectionId: string,
): Partial<LibraryQuery> {
  return { collectionIds: toggleListValue(query.collectionIds, collectionId) };
}

export function toggleVisibilityFilter(
  query: Pick<LibraryQuery, "visibility">,
  visibility: LibraryQuery["visibility"][number],
): Partial<LibraryQuery> {
  return { visibility: toggleListValue(query.visibility, visibility) };
}

/** Clicking the active rating preset returns to "Any". */
export function toggleRatingFilter(
  query: Pick<LibraryQuery, "minRating">,
  rating: number,
): Partial<LibraryQuery> {
  return { minRating: query.minRating === rating ? undefined : rating };
}

export function setIncludeUnrated(
  includeUnrated: boolean,
): Partial<LibraryQuery> {
  return { includeUnrated };
}

/** Clicking the active playtime preset returns to the free range. */
export function togglePlaytimePreset(
  query: Pick<LibraryQuery, "playtimeMinSeconds" | "playtimeMaxSeconds">,
  preset: LibraryPlaytimePreset,
): Partial<LibraryQuery> {
  const active =
    getLibraryPlaytimePreset(query.playtimeMinSeconds, query.playtimeMaxSeconds)
      ?.value === preset.value;

  return active
    ? { playtimeMinSeconds: undefined, playtimeMaxSeconds: undefined }
    : {
        playtimeMinSeconds: preset.minSeconds,
        playtimeMaxSeconds: preset.maxSeconds,
      };
}

export function hoursToSeconds(hours: number): number {
  return Math.max(0, Math.round(hours * 3600));
}

/** Hours for the free range inputs; empty when there is no bound. */
export function secondsToHoursInput(seconds: number | undefined): string {
  if (seconds == null) return "";
  const hours = Math.round((seconds / 3600) * 10) / 10;
  return String(hours);
}

export function parseHoursInput(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  const hours = Number(trimmed);
  if (!Number.isFinite(hours) || hours < 0) return undefined;
  return hoursToSeconds(hours);
}

export function setPlaytimeBounds(
  minSeconds: number | undefined,
  maxSeconds: number | undefined,
): Partial<LibraryQuery> {
  return {
    playtimeMinSeconds: minSeconds,
    playtimeMaxSeconds: maxSeconds,
  };
}

export function setReleaseYearBounds(
  from: number | undefined,
  to: number | undefined,
): Partial<LibraryQuery> {
  return { releaseYearFrom: from, releaseYearTo: to };
}

export function parseYearInput(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  const year = Number(trimmed);
  return Number.isInteger(year) && year >= 0 ? year : undefined;
}

/** Clicking the active preset clears the whole "added" group. */
export function toggleAddedPreset(
  query: Pick<LibraryQuery, "added">,
  preset: LibraryAddedPreset,
): Partial<LibraryQuery> {
  if (query.added === preset) {
    return { added: undefined, addedFrom: undefined, addedTo: undefined };
  }

  return {
    added: preset,
    ...(preset === "custom"
      ? {}
      : { addedFrom: undefined, addedTo: undefined }),
  };
}

export function setAddedCustomDates(
  from: string | undefined,
  to: string | undefined,
): Partial<LibraryQuery> {
  return { added: "custom", addedFrom: from, addedTo: to };
}

/** `undefined` types mean the server default (main + remake). */
export function getContentTypeSelection(
  query: Pick<LibraryQuery, "types">,
): LibraryContentTypeGroup[] {
  return query.types ?? [...DEFAULT_LIBRARY_CONTENT_TYPES];
}

export function toggleContentType(
  query: Pick<LibraryQuery, "types">,
  type: LibraryContentTypeGroup,
): Partial<LibraryQuery> {
  const current = getContentTypeSelection(query);
  const next = sortLibraryContentTypes(toggleListValue(current, type));

  return {
    types:
      next.length === 0 || isDefaultLibraryContentTypes(next)
        ? undefined
        : next,
  };
}

function swapIfInverted(
  from: number | undefined,
  to: number | undefined,
): [number | undefined, number | undefined] {
  return from != null && to != null && from > to ? [to, from] : [from, to];
}

function swapDatesIfInverted(
  from: string | undefined,
  to: string | undefined,
): [string | undefined, string | undefined] {
  return from != null && to != null && from > to ? [to, from] : [from, to];
}

/**
 * Keeps the draft request-safe: the free range inputs can temporarily invert a
 * range while the user types, and the server rejects inverted ranges with 400.
 */
export function normalizeLibraryQueryRanges(query: LibraryQuery): LibraryQuery {
  const next: LibraryQuery = { ...query };

  [next.playtimeMinSeconds, next.playtimeMaxSeconds] = swapIfInverted(
    next.playtimeMinSeconds,
    next.playtimeMaxSeconds,
  );
  [next.releaseYearFrom, next.releaseYearTo] = swapIfInverted(
    next.releaseYearFrom,
    next.releaseYearTo,
  );
  [next.finishYearFrom, next.finishYearTo] = swapIfInverted(
    next.finishYearFrom,
    next.finishYearTo,
  );

  if (next.added === "custom") {
    [next.addedFrom, next.addedTo] = swapDatesIfInverted(
      next.addedFrom,
      next.addedTo,
    );
  }

  if (next.types != null) next.types = sortLibraryContentTypes(next.types);

  return next;
}
