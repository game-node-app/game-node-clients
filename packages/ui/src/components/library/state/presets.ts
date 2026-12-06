/**
 * Filter presets and sort/group options of the library screen. Values are the
 * canonical ids used by the URL and request adapters; labels are i18n keys so
 * the state module stays free of user-facing strings.
 */

export type LibrarySortKey =
  | "addedDate"
  | "lastActivity"
  | "releaseDate"
  | "title"
  | "rating"
  | "playtime"
  | "userCustom";

export type LibrarySortDirection = "asc" | "desc";

export type LibraryGroupBy =
  | "status"
  | "platform"
  | "releaseYear"
  | "finishYear"
  | "genre"
  | "collection";

export type LibraryLayout = "grid" | "table";

export type LibraryAddedPreset = "30d" | "year" | "lastYear" | "custom";

export interface LibrarySortOption {
  value: LibrarySortKey;
  /** Full option label in the sort menu (`library.sort.keys.*`). */
  labelKey: string;
  /** Direction applied when the user switches to this key. */
  defaultDirection: LibrarySortDirection;
  /** `userCustom` is only valid inside a collection listing. */
  collectionOnly?: boolean;
}

export const LIBRARY_SORT_OPTIONS: readonly LibrarySortOption[] = [
  {
    value: "addedDate",
    labelKey: "library.sort.keys.addedDate",
    defaultDirection: "desc",
  },
  {
    value: "lastActivity",
    labelKey: "library.sort.keys.lastActivity",
    defaultDirection: "desc",
  },
  {
    value: "releaseDate",
    labelKey: "library.sort.keys.releaseDate",
    defaultDirection: "desc",
  },
  {
    value: "title",
    labelKey: "library.sort.keys.title",
    defaultDirection: "asc",
  },
  {
    value: "rating",
    labelKey: "library.sort.keys.rating",
    defaultDirection: "desc",
  },
  {
    value: "playtime",
    labelKey: "library.sort.keys.playtime",
    defaultDirection: "desc",
  },
  {
    value: "userCustom",
    labelKey: "library.sort.keys.userCustom",
    defaultDirection: "asc",
    collectionOnly: true,
  },
];

export function isLibrarySortKey(
  value: string | null | undefined,
): value is LibrarySortKey {
  return LIBRARY_SORT_OPTIONS.some((option) => option.value === value);
}

export function getLibrarySortOption(sort: LibrarySortKey): LibrarySortOption {
  return (
    LIBRARY_SORT_OPTIONS.find((option) => option.value === sort) ??
    LIBRARY_SORT_OPTIONS[0]
  );
}

export function getDefaultLibrarySortDirection(
  sort: LibrarySortKey,
): LibrarySortDirection {
  return getLibrarySortOption(sort).defaultDirection;
}

/** Compact toolbar label, direction-specific (`library.sort.short.*`). */
export function getLibrarySortShortLabelKey(
  sort: LibrarySortKey,
  direction: LibrarySortDirection,
): string {
  const suffix = direction === "asc" ? "Asc" : "Desc";
  return `library.sort.short.${sort}${suffix}`;
}

export interface LibraryGroupOption {
  value: LibraryGroupBy;
  labelKey: string;
}

export const LIBRARY_GROUP_OPTIONS: readonly LibraryGroupOption[] = [
  { value: "status", labelKey: "library.group.keys.status" },
  { value: "platform", labelKey: "library.group.keys.platform" },
  { value: "releaseYear", labelKey: "library.group.keys.releaseYear" },
  { value: "finishYear", labelKey: "library.group.keys.finishYear" },
  { value: "genre", labelKey: "library.group.keys.genre" },
  { value: "collection", labelKey: "library.group.keys.collection" },
];

export function isLibraryGroupBy(
  value: string | null | undefined,
): value is LibraryGroupBy {
  return LIBRARY_GROUP_OPTIONS.some((option) => option.value === value);
}

export const LIBRARY_LAYOUTS: readonly LibraryLayout[] = ["grid", "table"];

export function isLibraryLayout(
  value: string | null | undefined,
): value is LibraryLayout {
  return value === "grid" || value === "table";
}

export function isLibraryAddedPreset(
  value: string | null | undefined,
): value is LibraryAddedPreset {
  return (
    value === "30d" ||
    value === "year" ||
    value === "lastYear" ||
    value === "custom"
  );
}

export interface LibraryPlaytimePreset {
  value: string;
  /** Inclusive lower bound in synced seconds; `undefined` means no lower bound. */
  minSeconds: number | undefined;
  /** Inclusive upper bound in synced seconds; `undefined` means no upper bound. */
  maxSeconds: number | undefined;
  labelKey: string;
}

const HOUR = 3600;

/**
 * The presets partition the playtime range without overlap. The server bounds
 * are inclusive, so each non-last preset ends one second before the next
 * preset starts.
 */
export const LIBRARY_PLAYTIME_PRESETS: readonly LibraryPlaytimePreset[] = [
  {
    value: "under5h",
    minSeconds: undefined,
    maxSeconds: 5 * HOUR - 1,
    labelKey: "library.filters.playtime.under5",
  },
  {
    value: "5to20h",
    minSeconds: 5 * HOUR,
    maxSeconds: 20 * HOUR - 1,
    labelKey: "library.filters.playtime.from5To20",
  },
  {
    value: "20to50h",
    minSeconds: 20 * HOUR,
    maxSeconds: 50 * HOUR - 1,
    labelKey: "library.filters.playtime.from20To50",
  },
  {
    value: "50hPlus",
    minSeconds: 50 * HOUR,
    maxSeconds: undefined,
    labelKey: "library.filters.playtime.over50",
  },
];

export interface LibraryRatingPreset {
  value: number;
  labelKey: string;
}

export const LIBRARY_RATING_PRESETS: readonly LibraryRatingPreset[] = [
  { value: 1, labelKey: "library.filters.rating.atLeast" },
  { value: 2, labelKey: "library.filters.rating.atLeast" },
  { value: 3, labelKey: "library.filters.rating.atLeast" },
  { value: 4, labelKey: "library.filters.rating.atLeast" },
  { value: 5, labelKey: "library.filters.rating.atLeast" },
];

export interface LibraryAddedPresetOption {
  value: LibraryAddedPreset;
  labelKey: string;
}

export const LIBRARY_ADDED_PRESETS: readonly LibraryAddedPresetOption[] = [
  { value: "30d", labelKey: "library.filters.added.last30Days" },
  { value: "year", labelKey: "library.filters.added.thisYear" },
  { value: "lastYear", labelKey: "library.filters.added.lastYear" },
  { value: "custom", labelKey: "library.filters.added.custom" },
];

export function getLibraryPlaytimePreset(
  minSeconds: number | undefined,
  maxSeconds: number | undefined,
): LibraryPlaytimePreset | undefined {
  return LIBRARY_PLAYTIME_PRESETS.find(
    (preset) =>
      preset.minSeconds === minSeconds && preset.maxSeconds === maxSeconds,
  );
}

/** Default table columns in the order shown by the Figma W2 frame. */
export type LibraryTableColumn =
  | "status"
  | "platforms"
  | "rating"
  | "playtime"
  | "addedAt"
  | "finishedAt"
  | "releaseDate"
  | "collections"
  | "visibility";

export const LIBRARY_TABLE_COLUMNS: readonly LibraryTableColumn[] = [
  "status",
  "platforms",
  "rating",
  "playtime",
  "addedAt",
  "finishedAt",
  "releaseDate",
  "collections",
  "visibility",
];

export function isLibraryTableColumn(
  value: string | null | undefined,
): value is LibraryTableColumn {
  return LIBRARY_TABLE_COLUMNS.some((column) => column === value);
}

export type LibraryCoverSize = "s" | "m" | "l" | "xl";

export const LIBRARY_COVER_SIZES: readonly LibraryCoverSize[] = [
  "s",
  "m",
  "l",
  "xl",
];

export type LibraryDensity = "comfortable" | "compact";
