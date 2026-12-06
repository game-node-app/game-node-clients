import dayjs from "dayjs";
import type {
  FindCollectionEntriesGameFilterDto,
  FindCollectionEntriesOrderBy,
} from "@repo/wrapper/server";
import type {
  LibraryEntriesRequest,
  LibraryScope,
  LibrarySummaryFacet,
  LibrarySummaryFilters,
} from "#@/components/library/api/types";
import { LIBRARY_ENTRIES_DEFAULT_LIMIT } from "#@/components/library/api/libraryApi";
import {
  getLibraryContentTypeCategories,
  isDefaultLibraryContentTypes,
  isLibraryContentTypeGroup,
  sortLibraryContentTypes,
  type LibraryContentTypeGroup,
} from "#@/components/library/state/contentTypes";
import {
  getDefaultLibrarySortDirection,
  isLibraryAddedPreset,
  isLibraryGroupBy,
  isLibraryLayout,
  isLibrarySortKey,
  type LibraryAddedPreset,
  type LibraryGroupBy,
  type LibraryLayout,
  type LibrarySortDirection,
  type LibrarySortKey,
} from "#@/components/library/state/presets";

export const LIBRARY_ENTRY_STATUSES = [
  "playing",
  "finished",
  "planned",
  "dropped",
  "ongoing",
] as const;

export type LibraryEntryStatus = (typeof LIBRARY_ENTRY_STATUSES)[number];

export const LIBRARY_QUERY_VISIBILITY_VALUES = [
  "public",
  "followers",
  "private",
] as const;

export type LibraryVisibility =
  (typeof LIBRARY_QUERY_VISIBILITY_VALUES)[number];

export type LibraryMatch = "all" | "any";

/**
 * Every navigational state of the library screen. It maps 1:1 to the URL
 * schema in design.md §2 and to the request adapters in `library/api`.
 */
export interface LibraryQuery {
  search: string;
  status: LibraryEntryStatus[];
  platformIds: number[];
  genreIds: number[];
  collectionIds: string[];
  notInCollection: boolean;
  isFavorite: boolean;
  hasCustomCover: boolean;
  /** `false` is meaningful: "entries without a review". */
  hasReview: boolean | undefined;
  includeUnrated: boolean;
  minRating: number | undefined;
  playtimeMinSeconds: number | undefined;
  playtimeMaxSeconds: number | undefined;
  releaseYearFrom: number | undefined;
  releaseYearTo: number | undefined;
  finishYearFrom: number | undefined;
  finishYearTo: number | undefined;
  added: LibraryAddedPreset | undefined;
  addedFrom: string | undefined;
  addedTo: string | undefined;
  visibility: LibraryVisibility[];
  /** `undefined` means the server default content types (no `gameFilters`). */
  types: LibraryContentTypeGroup[] | undefined;
  inCommon: boolean;
  match: LibraryMatch;
  sort: LibrarySortKey;
  dir: LibrarySortDirection;
  group: LibraryGroupBy | undefined;
  layout: LibraryLayout;
  scope: "favorites" | undefined;
  /** Active saved view id (not stored inside a saved view's own query). */
  view: string | undefined;
  /** Active mobile segment. */
  tab: "collections" | undefined;
}

export interface LibraryQueryDefaults {
  sort: LibrarySortKey;
  dir: LibrarySortDirection;
}

export const DEFAULT_LIBRARY_QUERY_DEFAULTS: LibraryQueryDefaults = {
  sort: "addedDate",
  dir: "desc",
};

/** Collections default to their custom order (design.md §2). */
export const COLLECTION_LIBRARY_QUERY_DEFAULTS: LibraryQueryDefaults = {
  sort: "userCustom",
  dir: "asc",
};

export function createLibraryQuery(
  defaults: LibraryQueryDefaults = DEFAULT_LIBRARY_QUERY_DEFAULTS,
): LibraryQuery {
  return {
    search: "",
    status: [],
    platformIds: [],
    genreIds: [],
    collectionIds: [],
    notInCollection: false,
    isFavorite: false,
    hasCustomCover: false,
    hasReview: undefined,
    includeUnrated: false,
    minRating: undefined,
    playtimeMinSeconds: undefined,
    playtimeMaxSeconds: undefined,
    releaseYearFrom: undefined,
    releaseYearTo: undefined,
    finishYearFrom: undefined,
    finishYearTo: undefined,
    added: undefined,
    addedFrom: undefined,
    addedTo: undefined,
    visibility: [],
    types: undefined,
    inCommon: false,
    match: "all",
    sort: defaults.sort,
    dir: defaults.dir,
    group: undefined,
    layout: "grid",
    scope: undefined,
    view: undefined,
    tab: undefined,
  };
}

function isLibraryEntryStatus(
  value: string | null | undefined,
): value is LibraryEntryStatus {
  return LIBRARY_ENTRY_STATUSES.some((status) => status === value);
}

function isLibraryVisibility(
  value: string | null | undefined,
): value is LibraryVisibility {
  return LIBRARY_QUERY_VISIBILITY_VALUES.some((level) => level === value);
}

function splitList(params: URLSearchParams, key: string): string[] {
  return params
    .getAll(key)
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function readIntegerList(params: URLSearchParams, key: string): number[] {
  const values: number[] = [];
  for (const raw of splitList(params, key)) {
    const value = Number(raw);
    if (Number.isInteger(value) && value >= 0) values.push(value);
  }
  return unique(values);
}

interface NumberBounds {
  min?: number;
  max?: number;
  integer?: boolean;
}

function readNumber(
  params: URLSearchParams,
  key: string,
  bounds: NumberBounds = {},
): number | undefined {
  const raw = params.get(key);
  if (raw == null || raw.trim().length === 0) return undefined;

  const value = Number(raw);
  if (!Number.isFinite(value)) return undefined;
  if (bounds.integer === true && !Number.isInteger(value)) return undefined;
  if (bounds.min != null && value < bounds.min) return undefined;
  if (bounds.max != null && value > bounds.max) return undefined;

  return value;
}

function readBoolean(
  params: URLSearchParams,
  key: string,
): boolean | undefined {
  const raw = params.get(key);
  if (raw === "1" || raw === "true") return true;
  if (raw === "0" || raw === "false") return false;
  return undefined;
}

function readIsoDate(raw: string | null): string | undefined {
  if (raw == null || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return undefined;
  return dayjs(raw).isValid() ? raw : undefined;
}

function normalizeRange(
  from: number | undefined,
  to: number | undefined,
): [number | undefined, number | undefined] {
  if (from != null && to != null && from > to) return [to, from];
  return [from, to];
}

function normalizeDateRange(
  from: string | undefined,
  to: string | undefined,
): [string | undefined, string | undefined] {
  if (from != null && to != null && from > to) return [to, from];
  return [from, to];
}

/**
 * Parses the URL into a normalized `LibraryQuery`. Unknown parameters and
 * invalid values are ignored, falling back to the supplied defaults (sort and
 * direction differ on collection pages).
 */
export function parseLibraryQuery(
  params: URLSearchParams,
  defaults: LibraryQueryDefaults = DEFAULT_LIBRARY_QUERY_DEFAULTS,
): LibraryQuery {
  const status = unique(
    splitList(params, "status").filter(isLibraryEntryStatus),
  );
  const visibility = unique(
    splitList(params, "visibility").filter(isLibraryVisibility),
  );

  const contentTypes: LibraryContentTypeGroup[] = [];
  for (const raw of splitList(params, "types")) {
    if (isLibraryContentTypeGroup(raw)) contentTypes.push(raw);
  }
  const sortedContentTypes = sortLibraryContentTypes(contentTypes);
  const types =
    sortedContentTypes.length === 0 ||
    isDefaultLibraryContentTypes(sortedContentTypes)
      ? undefined
      : sortedContentTypes;

  const addedRaw = params.get("added");
  const added = isLibraryAddedPreset(addedRaw) ? addedRaw : undefined;
  const [addedFrom, addedTo] = normalizeDateRange(
    added === "custom" ? readIsoDate(params.get("addedFrom")) : undefined,
    added === "custom" ? readIsoDate(params.get("addedTo")) : undefined,
  );

  const [playtimeMinSeconds, playtimeMaxSeconds] = normalizeRange(
    readNumber(params, "playtimeMinSeconds", {
      min: 0,
      integer: true,
    }),
    readNumber(params, "playtimeMaxSeconds", { min: 0, integer: true }),
  );
  const [releaseYearFrom, releaseYearTo] = normalizeRange(
    readNumber(params, "releaseYearFrom", { min: 0, integer: true }),
    readNumber(params, "releaseYearTo", { min: 0, integer: true }),
  );
  const [finishYearFrom, finishYearTo] = normalizeRange(
    readNumber(params, "finishYearFrom", { min: 0, integer: true }),
    readNumber(params, "finishYearTo", { min: 0, integer: true }),
  );

  const rawSort = params.get("sort");
  const sort =
    isLibrarySortKey(rawSort) &&
    (rawSort !== "userCustom" || defaults.sort === "userCustom")
      ? rawSort
      : undefined;
  const rawDir = params.get("dir");
  const dir: LibrarySortDirection =
    rawDir === "asc" || rawDir === "desc"
      ? rawDir
      : sort != null
        ? getDefaultLibrarySortDirection(sort)
        : defaults.dir;

  const rawGroup = params.get("group");
  const group = isLibraryGroupBy(rawGroup) ? rawGroup : undefined;
  const rawLayout = params.get("layout");
  const layout: LibraryLayout = isLibraryLayout(rawLayout) ? rawLayout : "grid";
  const rawView = params.get("view")?.trim();

  return {
    search: params.get("search") ?? "",
    status,
    platformIds: readIntegerList(params, "platformIds"),
    genreIds: readIntegerList(params, "genreIds"),
    collectionIds: unique(splitList(params, "collectionIds")),
    notInCollection: readBoolean(params, "notInCollection") === true,
    isFavorite: readBoolean(params, "isFavorite") === true,
    hasCustomCover: readBoolean(params, "hasCustomCover") === true,
    hasReview: readBoolean(params, "hasReview"),
    includeUnrated: readBoolean(params, "includeUnrated") === true,
    minRating: readNumber(params, "minRating", { min: 1, max: 5 }),
    playtimeMinSeconds,
    playtimeMaxSeconds,
    releaseYearFrom,
    releaseYearTo,
    finishYearFrom,
    finishYearTo,
    added,
    addedFrom,
    addedTo,
    visibility,
    types,
    inCommon: readBoolean(params, "inCommon") === true,
    match: params.get("match") === "any" ? "any" : "all",
    sort: sort ?? defaults.sort,
    dir,
    group,
    layout,
    scope: params.get("scope") === "favorites" ? "favorites" : undefined,
    view: rawView ? rawView : undefined,
    tab: params.get("tab") === "collections" ? "collections" : undefined,
  };
}

/**
 * Serializes a query into flat URL parameters using the API names. Lists are
 * comma-separated, defaults are omitted, and unknown values never survive.
 * Returns an empty string when nothing needs to be in the URL.
 */
export function serializeLibraryQuery(
  query: LibraryQuery,
  defaults: LibraryQueryDefaults = DEFAULT_LIBRARY_QUERY_DEFAULTS,
): string {
  const params = new URLSearchParams();
  const search = query.search.trim();

  if (search.length > 0) params.set("search", search);

  const status = LIBRARY_ENTRY_STATUSES.filter((value) =>
    query.status.includes(value),
  );
  if (status.length > 0) params.set("status", unique(status).join(","));

  const platformIds = unique(query.platformIds);
  if (platformIds.length > 0) params.set("platformIds", platformIds.join(","));

  const genreIds = unique(query.genreIds);
  if (genreIds.length > 0) params.set("genreIds", genreIds.join(","));

  const collectionIds = unique(query.collectionIds);
  if (collectionIds.length > 0)
    params.set("collectionIds", collectionIds.join(","));

  if (query.notInCollection) params.set("notInCollection", "1");
  if (query.isFavorite) params.set("isFavorite", "1");
  if (query.hasCustomCover) params.set("hasCustomCover", "1");
  if (query.hasReview === true) params.set("hasReview", "1");
  if (query.hasReview === false) params.set("hasReview", "0");
  if (query.minRating != null) params.set("minRating", String(query.minRating));
  if (query.includeUnrated) params.set("includeUnrated", "1");
  if (query.playtimeMinSeconds != null)
    params.set("playtimeMinSeconds", String(query.playtimeMinSeconds));
  if (query.playtimeMaxSeconds != null)
    params.set("playtimeMaxSeconds", String(query.playtimeMaxSeconds));
  if (query.releaseYearFrom != null)
    params.set("releaseYearFrom", String(query.releaseYearFrom));
  if (query.releaseYearTo != null)
    params.set("releaseYearTo", String(query.releaseYearTo));
  if (query.finishYearFrom != null)
    params.set("finishYearFrom", String(query.finishYearFrom));
  if (query.finishYearTo != null)
    params.set("finishYearTo", String(query.finishYearTo));

  if (query.added != null) {
    params.set("added", query.added);
    if (query.added === "custom") {
      if (query.addedFrom != null) params.set("addedFrom", query.addedFrom);
      if (query.addedTo != null) params.set("addedTo", query.addedTo);
    }
  }

  const visibility = LIBRARY_QUERY_VISIBILITY_VALUES.filter((value) =>
    query.visibility.includes(value),
  );
  if (visibility.length > 0)
    params.set("visibility", unique(visibility).join(","));

  if (query.types != null && !isDefaultLibraryContentTypes(query.types)) {
    const types = sortLibraryContentTypes(query.types);
    if (types.length > 0) params.set("types", types.join(","));
  }

  if (query.inCommon) params.set("inCommon", "1");
  if (query.match === "any") params.set("match", "any");

  if (query.sort !== defaults.sort) params.set("sort", query.sort);
  if (query.dir !== defaults.dir) params.set("dir", query.dir);
  if (query.group != null) params.set("group", query.group);
  if (query.layout !== "grid") params.set("layout", query.layout);
  if (query.scope === "favorites") params.set("scope", "favorites");
  if (query.view != null) params.set("view", query.view);
  if (query.tab === "collections") params.set("tab", "collections");

  // Keep the stored query readable: comma is legal inside a query value.
  return params.toString().replace(/%2C/g, ",");
}

/**
 * Applies the current URL schema to a saved view's stored query. Old views may
 * carry dropped parameters or two sort keys; replaying them can never send an
 * invalid request. `view` and `tab` are session state, not part of a view.
 */
export function sanitizeSavedViewQuery(query: string): string {
  const normalized = query.startsWith("?") ? query.slice(1) : query;
  const parsed = parseLibraryQuery(new URLSearchParams(normalized));
  return serializeLibraryQuery({
    ...parsed,
    view: undefined,
    tab: undefined,
  });
}

export interface LibraryAddedRange {
  from?: string;
  to?: string;
}

/**
 * Resolves the `added` presets into absolute ISO dates at request time, so a
 * saved view keeps its relative meaning. `now` is injectable for tests.
 */
export function resolveLibraryAddedRange(
  query: Pick<LibraryQuery, "added" | "addedFrom" | "addedTo">,
  now: Date = new Date(),
): LibraryAddedRange {
  const today = dayjs(now);

  switch (query.added) {
    case "30d":
      return {
        from: today.subtract(30, "day").startOf("day").toISOString(),
        to: today.toISOString(),
      };
    case "year":
      return {
        from: today.startOf("year").toISOString(),
        to: today.endOf("year").toISOString(),
      };
    case "lastYear":
      return {
        from: today.subtract(1, "year").startOf("year").toISOString(),
        to: today.subtract(1, "year").endOf("year").toISOString(),
      };
    case "custom": {
      const from = query.addedFrom
        ? dayjs(query.addedFrom).startOf("day").toISOString()
        : undefined;
      const to = query.addedTo
        ? dayjs(query.addedTo).endOf("day").toISOString()
        : undefined;
      return { from, to };
    }
    default:
      return {};
  }
}

export interface ToLibraryEntriesRequestOptions {
  offset?: number;
  limit?: number;
}

/**
 * Builds the object the listing adapter consumes. `added` presets become dates
 * only here, and `types` becomes `gameFilters` only when it differs from the
 * server default.
 */
export function toLibraryEntriesRequest(
  query: LibraryQuery,
  options: ToLibraryEntriesRequestOptions = {},
): LibraryEntriesRequest {
  const addedRange = resolveLibraryAddedRange(query);
  const search = query.search.trim();
  const orderBy: FindCollectionEntriesOrderBy = {
    [query.sort]: query.dir === "asc" ? "ASC" : "DESC",
  };

  return {
    ...(search.length > 0 ? { search } : {}),
    ...(query.status.length > 0 ? { status: [...query.status] } : {}),
    ...(query.platformIds.length > 0
      ? { platformIds: [...query.platformIds] }
      : {}),
    ...(query.genreIds.length > 0 ? { genreIds: [...query.genreIds] } : {}),
    ...(query.collectionIds.length > 0
      ? { collectionIds: [...query.collectionIds] }
      : {}),
    ...(query.notInCollection ? { notInCollection: true } : {}),
    ...(query.isFavorite ? { isFavorite: true } : {}),
    ...(query.hasReview != null ? { hasReview: query.hasReview } : {}),
    ...(query.minRating != null ? { minRating: query.minRating } : {}),
    ...(query.includeUnrated ? { includeUnrated: true } : {}),
    ...(query.playtimeMinSeconds != null
      ? { playtimeMinSeconds: query.playtimeMinSeconds }
      : {}),
    ...(query.playtimeMaxSeconds != null
      ? { playtimeMaxSeconds: query.playtimeMaxSeconds }
      : {}),
    ...(query.releaseYearFrom != null
      ? { releaseYearFrom: query.releaseYearFrom }
      : {}),
    ...(query.releaseYearTo != null
      ? { releaseYearTo: query.releaseYearTo }
      : {}),
    ...(query.finishYearFrom != null
      ? { finishYearFrom: query.finishYearFrom }
      : {}),
    ...(query.finishYearTo != null ? { finishYearTo: query.finishYearTo } : {}),
    ...(addedRange.from != null ? { addedFrom: addedRange.from } : {}),
    ...(addedRange.to != null ? { addedTo: addedRange.to } : {}),
    ...(query.visibility.length > 0
      ? { visibility: [...query.visibility] }
      : {}),
    ...(query.inCommon ? { inCommon: true } : {}),
    match: query.match,
    orderBy,
    ...(query.types != null && !isDefaultLibraryContentTypes(query.types)
      ? {
          gameFilters: {
            category: getLibraryContentTypeCategories(
              query.types,
            ) as FindCollectionEntriesGameFilterDto["category"],
          },
        }
      : {}),
    ...(query.hasCustomCover ? { hasCustomCover: true } : {}),
    offset: options.offset ?? 0,
    limit: options.limit ?? LIBRARY_ENTRIES_DEFAULT_LIMIT,
  };
}

/** Same filters as the listing, without sort and paging, for the summary. */
export function toLibrarySummaryFilters(
  query: LibraryQuery,
): LibrarySummaryFilters {
  const filters: Partial<LibraryEntriesRequest> = {
    ...toLibraryEntriesRequest(query),
  };
  delete filters.orderBy;
  delete filters.offset;
  delete filters.limit;
  return filters as LibrarySummaryFilters;
}

/** Clears every filter group, keeping search, sort, group, layout and scope. */
export function clearLibraryFilters(query: LibraryQuery): LibraryQuery {
  return {
    ...query,
    status: [],
    platformIds: [],
    genreIds: [],
    collectionIds: [],
    notInCollection: false,
    isFavorite: false,
    hasCustomCover: false,
    hasReview: undefined,
    includeUnrated: false,
    minRating: undefined,
    playtimeMinSeconds: undefined,
    playtimeMaxSeconds: undefined,
    releaseYearFrom: undefined,
    releaseYearTo: undefined,
    finishYearFrom: undefined,
    finishYearTo: undefined,
    added: undefined,
    addedFrom: undefined,
    addedTo: undefined,
    visibility: [],
    types: undefined,
    inCommon: false,
    match: "all",
    view: undefined,
  };
}

/**
 * One chip per filter group. The UI is responsible for translating the values;
 * `clear` removes exactly that group from the query.
 */
export type LibraryActiveFilterChip =
  | {
      key: "status";
      values: LibraryEntryStatus[];
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "platform";
      values: number[];
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "genre";
      values: number[];
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "collection";
      values: string[];
      clear: Partial<LibraryQuery>;
    }
  | { key: "outsideCollections"; clear: Partial<LibraryQuery> }
  | { key: "favorite"; clear: Partial<LibraryQuery> }
  | { key: "customCover"; clear: Partial<LibraryQuery> }
  | {
      key: "hasReview";
      hasReview: boolean;
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "rating";
      minRating: number | undefined;
      includeUnrated: boolean;
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "playtime";
      minSeconds: number | undefined;
      maxSeconds: number | undefined;
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "releaseYear";
      from: number | undefined;
      to: number | undefined;
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "finishYear";
      from: number | undefined;
      to: number | undefined;
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "added";
      preset: LibraryAddedPreset;
      from: string | undefined;
      to: string | undefined;
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "visibility";
      values: LibraryVisibility[];
      clear: Partial<LibraryQuery>;
    }
  | {
      key: "type";
      values: LibraryContentTypeGroup[];
      clear: Partial<LibraryQuery>;
    }
  | { key: "common"; clear: Partial<LibraryQuery> };

const NO_ADDED_FILTERS = {
  added: undefined,
  addedFrom: undefined,
  addedTo: undefined,
} as const;

export function getActiveLibraryFilterChips(
  query: LibraryQuery,
): LibraryActiveFilterChip[] {
  const chips: LibraryActiveFilterChip[] = [];

  if (query.status.length > 0) {
    chips.push({
      key: "status",
      values: query.status,
      clear: { status: [] },
    });
  }
  if (query.platformIds.length > 0) {
    chips.push({
      key: "platform",
      values: query.platformIds,
      clear: { platformIds: [] },
    });
  }
  if (query.genreIds.length > 0) {
    chips.push({
      key: "genre",
      values: query.genreIds,
      clear: { genreIds: [] },
    });
  }
  if (query.collectionIds.length > 0) {
    chips.push({
      key: "collection",
      values: query.collectionIds,
      clear: { collectionIds: [] },
    });
  }
  if (query.notInCollection) {
    chips.push({
      key: "outsideCollections",
      clear: { notInCollection: false },
    });
  }
  if (query.isFavorite) {
    chips.push({ key: "favorite", clear: { isFavorite: false } });
  }
  if (query.hasCustomCover) {
    chips.push({ key: "customCover", clear: { hasCustomCover: false } });
  }
  if (query.hasReview != null) {
    chips.push({
      key: "hasReview",
      hasReview: query.hasReview,
      clear: { hasReview: undefined },
    });
  }
  if (query.minRating != null || query.includeUnrated) {
    chips.push({
      key: "rating",
      minRating: query.minRating,
      includeUnrated: query.includeUnrated,
      clear: { minRating: undefined, includeUnrated: false },
    });
  }
  if (query.playtimeMinSeconds != null || query.playtimeMaxSeconds != null) {
    chips.push({
      key: "playtime",
      minSeconds: query.playtimeMinSeconds,
      maxSeconds: query.playtimeMaxSeconds,
      clear: {
        playtimeMinSeconds: undefined,
        playtimeMaxSeconds: undefined,
      },
    });
  }
  if (query.releaseYearFrom != null || query.releaseYearTo != null) {
    chips.push({
      key: "releaseYear",
      from: query.releaseYearFrom,
      to: query.releaseYearTo,
      clear: { releaseYearFrom: undefined, releaseYearTo: undefined },
    });
  }
  if (query.finishYearFrom != null || query.finishYearTo != null) {
    chips.push({
      key: "finishYear",
      from: query.finishYearFrom,
      to: query.finishYearTo,
      clear: { finishYearFrom: undefined, finishYearTo: undefined },
    });
  }
  if (query.added != null) {
    chips.push({
      key: "added",
      preset: query.added,
      from: query.addedFrom,
      to: query.addedTo,
      clear: { ...NO_ADDED_FILTERS },
    });
  }
  if (query.visibility.length > 0) {
    chips.push({
      key: "visibility",
      values: query.visibility,
      clear: { visibility: [] },
    });
  }
  if (query.types != null) {
    chips.push({
      key: "type",
      values: query.types,
      clear: { types: undefined },
    });
  }
  if (query.inCommon) {
    chips.push({ key: "common", clear: { inCommon: false } });
  }

  return chips;
}

export function countActiveLibraryFilters(query: LibraryQuery): number {
  return getActiveLibraryFilterChips(query).length;
}

export function hasActiveLibraryFilters(query: LibraryQuery): boolean {
  return getActiveLibraryFilterChips(query).length > 0;
}

export function getLibraryScope(
  query: Pick<LibraryQuery, "scope">,
  collectionId?: string | null,
): LibraryScope {
  if (collectionId) return "collection";
  if (query.scope === "favorites") return "favorites";
  return "library";
}

const OWNER_SUMMARY_FACETS: readonly LibrarySummaryFacet[] = [
  "statuses",
  "favorites",
  "platforms",
  "genres",
  "categories",
  "collections",
  "outsideAnyCollection",
  "visibility",
  "totalPlaytime",
];

const VISITOR_SUMMARY_FACETS: readonly LibrarySummaryFacet[] = [
  "statuses",
  "favorites",
  "platforms",
  "genres",
  "categories",
  "collections",
  "outsideAnyCollection",
  "totalPlaytime",
];

/**
 * Facets rendered by the screen: the sidebar counts, the header and the filter
 * panel. `visibility` is owner-only and `inCommon` is visitor-only.
 */
export function getLibrarySummaryFacets({
  isOwner,
  isSignedIn,
}: {
  isOwner: boolean;
  isSignedIn: boolean;
}): LibrarySummaryFacet[] {
  if (isOwner) return [...OWNER_SUMMARY_FACETS];
  return [
    ...VISITOR_SUMMARY_FACETS,
    ...(!isOwner && isSignedIn ? (["inCommon"] as const) : []),
  ];
}
