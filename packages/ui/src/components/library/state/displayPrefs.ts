import {
  isLibraryTableColumn,
  LIBRARY_COVER_SIZES,
  LIBRARY_TABLE_COLUMNS,
  type LibraryCoverSize,
  type LibraryDensity,
  type LibraryTableColumn,
} from "#@/components/library/state/presets";

/** What is rendered on top of a cover card (W1 display prefs). */
export interface LibraryCoverDisplayPrefs {
  title: boolean;
  status: boolean;
  platformAndPlaytime: boolean;
  rating: boolean;
  favorite: boolean;
  quickActions: boolean;
}

export interface LibraryGridDisplayPrefs {
  coverSize: LibraryCoverSize;
  density: LibraryDensity;
  /** 2, 3 or 4 columns below 768 px (M1). */
  mobileColumns: 2 | 3 | 4;
  cover: LibraryCoverDisplayPrefs;
}

export interface LibraryTableDisplayPrefs {
  /** Full column order; "Jogo" (title) is fixed and not part of this list. */
  columns: LibraryTableColumn[];
  hiddenColumns: LibraryTableColumn[];
}

export interface LibraryDisplayPrefs {
  grid: LibraryGridDisplayPrefs;
  table: LibraryTableDisplayPrefs;
}

/** Display preferences live on the device, one key per layout. */
export const LIBRARY_DISPLAY_PREFS_STORAGE_KEYS = {
  grid: "gn-library-display-prefs:grid",
  table: "gn-library-display-prefs:table",
} as const;

export const LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS: LibraryGridDisplayPrefs = {
  coverSize: "m",
  density: "comfortable",
  mobileColumns: 3,
  cover: {
    title: true,
    status: false,
    platformAndPlaytime: true,
    rating: true,
    favorite: true,
    quickActions: true,
  },
};

export const LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS: LibraryTableDisplayPrefs = {
  columns: [...LIBRARY_TABLE_COLUMNS],
  // The W2 table shows these three columns off: the design's "Colunas" menu
  // keeps them available but unchecked until the user enables them.
  hiddenColumns: ["finishedAt", "releaseDate", "collections"],
};

export const LIBRARY_DISPLAY_PREFS_DEFAULTS: LibraryDisplayPrefs = {
  grid: LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS,
  table: LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function isCoverSize(value: unknown): value is LibraryCoverSize {
  return (
    typeof value === "string" &&
    (LIBRARY_COVER_SIZES as readonly string[]).includes(value)
  );
}

function isDensity(value: unknown): value is LibraryDensity {
  return value === "comfortable" || value === "compact";
}

/**
 * Merges a stored value over the defaults, ignoring unknown fields and invalid
 * values. Safe for old versions of the preference shape.
 */
export function sanitizeLibraryGridDisplayPrefs(
  value: unknown,
): LibraryGridDisplayPrefs {
  if (!isRecord(value)) return LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS;

  const cover = isRecord(value.cover) ? value.cover : {};
  const defaults = LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS;
  const mobileColumns =
    value.mobileColumns === 2 ||
    value.mobileColumns === 3 ||
    value.mobileColumns === 4
      ? value.mobileColumns
      : defaults.mobileColumns;

  return {
    coverSize: isCoverSize(value.coverSize)
      ? value.coverSize
      : defaults.coverSize,
    density: isDensity(value.density) ? value.density : defaults.density,
    mobileColumns,
    cover: {
      title: readBoolean(cover.title, defaults.cover.title),
      status: readBoolean(cover.status, defaults.cover.status),
      platformAndPlaytime: readBoolean(
        cover.platformAndPlaytime,
        defaults.cover.platformAndPlaytime,
      ),
      rating: readBoolean(cover.rating, defaults.cover.rating),
      favorite: readBoolean(cover.favorite, defaults.cover.favorite),
      quickActions: readBoolean(
        cover.quickActions,
        defaults.cover.quickActions,
      ),
    },
  };
}

/**
 * Columns are a full order; columns added by a newer client are appended so
 * they are visible instead of silently disappearing.
 */
export function sanitizeLibraryTableDisplayPrefs(
  value: unknown,
): LibraryTableDisplayPrefs {
  if (!isRecord(value)) return LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS;

  const storedColumns = Array.isArray(value.columns)
    ? value.columns.filter(
        (column): column is LibraryTableColumn =>
          typeof column === "string" && isLibraryTableColumn(column),
      )
    : [];

  const seen = new Set<LibraryTableColumn>();
  const columns: LibraryTableColumn[] = [];
  for (const column of [...storedColumns, ...LIBRARY_TABLE_COLUMNS]) {
    if (seen.has(column)) continue;
    seen.add(column);
    columns.push(column);
  }

  const hiddenColumns = Array.isArray(value.hiddenColumns)
    ? value.hiddenColumns.filter(
        (column): column is LibraryTableColumn =>
          typeof column === "string" &&
          isLibraryTableColumn(column) &&
          seen.has(column),
      )
    : [];

  return {
    columns,
    hiddenColumns: [...new Set(hiddenColumns)],
  };
}
