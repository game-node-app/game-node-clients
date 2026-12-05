import {
  CollectionEntriesPaginatedResponseDto,
  CollectionsEntriesService,
  FindCollectionEntriesForCollectionIdDto,
  FindCollectionEntriesOrderBy,
  LibrarySummaryResponseDto,
} from "@repo/wrapper/server";
import type {
  FetchLibraryEntriesArgs,
  FetchLibrarySummaryArgs,
  LibraryEntriesRequest,
  LibrarySummaryFacet,
} from "#@/components/library/api/types";

/**
 * Explicit page size for the library listing. The server builds its pagination
 * metadata from the raw requested `limit`, so every listing call sends one.
 */
export const LIBRARY_ENTRIES_DEFAULT_LIMIT = 30;

const ORDER_BY_KEYS = [
  "addedDate",
  "lastActivity",
  "releaseDate",
  "title",
  "rating",
  "playtime",
  "userCustom",
] as const;

const SUMMARY_FACETS: readonly LibrarySummaryFacet[] = [
  "statuses",
  "favorites",
  "platforms",
  "genres",
  "categories",
  "collections",
  "outsideAnyCollection",
  "visibility",
  "releaseYears",
  "finishYears",
  "hasCustomCover",
  "hasReview",
  "unrated",
  "inCommon",
  "totalPlaytime",
];

function normalizeSearch(search: string | undefined): string | undefined {
  if (search == null) return undefined;
  const trimmed = search.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeList<T>(values: T[] | undefined): T[] | undefined {
  if (values == null || values.length === 0) return undefined;
  return values;
}

function normalizeDirection(value: string | undefined): "ASC" | "DESC" {
  return value?.toUpperCase() === "ASC" ? "ASC" : "DESC";
}

/**
 * Keeps exactly one `orderBy` key. The server answers `400` when more than one
 * arrives, so callers may pass a loosely typed object and rely on this.
 */
export function normalizeLibraryOrderBy(
  orderBy: FindCollectionEntriesOrderBy | undefined,
): FindCollectionEntriesOrderBy | undefined {
  if (orderBy == null) return undefined;

  for (const key of ORDER_BY_KEYS) {
    const direction = orderBy[key];
    if (direction != null) {
      return { [key]: normalizeDirection(direction) };
    }
  }

  return undefined;
}

/**
 * Drops the values that only exist to mean "no filter" and applies the
 * defaults the listing contract expects (paging always explicit).
 */
export function normalizeLibraryEntriesRequest(
  request: LibraryEntriesRequest,
): FindCollectionEntriesForCollectionIdDto {
  const search = normalizeSearch(request.search);
  const status = normalizeList(request.status);
  const platformIds = normalizeList(request.platformIds);
  const genreIds = normalizeList(request.genreIds);
  const collectionIds = normalizeList(request.collectionIds);
  const visibility = normalizeList(request.visibility);
  const orderBy = normalizeLibraryOrderBy(request.orderBy);

  return {
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
    ...(platformIds ? { platformIds } : {}),
    ...(genreIds ? { genreIds } : {}),
    ...(collectionIds ? { collectionIds } : {}),
    ...(request.notInCollection === true ? { notInCollection: true } : {}),
    ...(request.isFavorite === true ? { isFavorite: true } : {}),
    // `hasReview: false` is a real filter ("entries without a review").
    ...(request.hasReview != null ? { hasReview: request.hasReview } : {}),
    ...(request.minRating != null ? { minRating: request.minRating } : {}),
    ...(request.includeUnrated === true ? { includeUnrated: true } : {}),
    ...(request.playtimeMinSeconds != null
      ? { playtimeMinSeconds: request.playtimeMinSeconds }
      : {}),
    ...(request.playtimeMaxSeconds != null
      ? { playtimeMaxSeconds: request.playtimeMaxSeconds }
      : {}),
    ...(request.releaseYearFrom != null
      ? { releaseYearFrom: request.releaseYearFrom }
      : {}),
    ...(request.releaseYearTo != null
      ? { releaseYearTo: request.releaseYearTo }
      : {}),
    ...(request.finishYearFrom != null
      ? { finishYearFrom: request.finishYearFrom }
      : {}),
    ...(request.finishYearTo != null
      ? { finishYearTo: request.finishYearTo }
      : {}),
    ...(request.addedFrom != null ? { addedFrom: request.addedFrom } : {}),
    ...(request.addedTo != null ? { addedTo: request.addedTo } : {}),
    ...(visibility ? { visibility } : {}),
    ...(request.inCommon === true ? { inCommon: true } : {}),
    ...(orderBy ? { orderBy } : {}),
    ...(request.gameFilters ? { gameFilters: request.gameFilters } : {}),
    ...(request.hasCustomCover === true ? { hasCustomCover: true } : {}),
    offset: request.offset ?? 0,
    limit: request.limit ?? LIBRARY_ENTRIES_DEFAULT_LIMIT,
  };
}

/**
 * The only caller of the generated positional listing methods for the library
 * and favorites routes. `scope: "collection"` goes through the collection POST,
 * which takes the same contract as a JSON body.
 */
export function fetchLibraryEntries({
  scope,
  ownerId,
  collectionId,
  request,
}: FetchLibraryEntriesArgs): Promise<CollectionEntriesPaginatedResponseDto> {
  const normalized = normalizeLibraryEntriesRequest(request);
  const { orderBy, gameFilters } = normalized;

  if (scope === "collection") {
    if (!collectionId) {
      throw new Error(
        "fetchLibraryEntries: collectionId is required for the collection scope",
      );
    }

    const body: FindCollectionEntriesForCollectionIdDto = {
      ...normalized,
      // `all` is the server default; only the non-default mode needs sending.
      ...(request.match === "any"
        ? { match: "any" as FindCollectionEntriesForCollectionIdDto["match"] }
        : {}),
    };

    return CollectionsEntriesService.collectionsEntriesControllerFindAllByCollectionIdV1(
      collectionId,
      body,
    );
  }

  const positionalArgs = [
    ownerId,
    normalized.search,
    normalized.status,
    normalized.platformIds,
    normalized.genreIds,
    normalized.collectionIds,
    normalized.notInCollection,
    normalized.isFavorite,
    normalized.hasReview,
    normalized.minRating,
    normalized.includeUnrated,
    normalized.playtimeMinSeconds,
    normalized.playtimeMaxSeconds,
    normalized.releaseYearFrom,
    normalized.releaseYearTo,
    normalized.finishYearFrom,
    normalized.finishYearTo,
    normalized.addedFrom,
    normalized.addedTo,
    normalized.visibility,
    normalized.inCommon,
    request.match ?? "all",
    orderBy,
    gameFilters,
    normalized.hasCustomCover,
    normalized.offset,
    normalized.limit,
  ] as const;

  if (scope === "favorites") {
    return CollectionsEntriesService.collectionsEntriesControllerFindFavoritesByLibraryIdV1(
      ...positionalArgs,
    );
  }

  return CollectionsEntriesService.collectionsEntriesControllerFindAllByLibraryIdV1(
    ...positionalArgs,
  );
}

function normalizeFacets(
  facets: LibrarySummaryFacet[] | undefined,
): LibrarySummaryFacet[] | undefined {
  if (facets == null || facets.length === 0) return undefined;

  const seen = new Set<LibrarySummaryFacet>();
  for (const facet of facets) {
    if (SUMMARY_FACETS.includes(facet)) seen.add(facet);
  }

  return seen.size > 0 ? [...seen].sort() : undefined;
}

/**
 * The only caller of the generated positional summary method. The summary
 * accepts the listing filters minus sort/paging, plus the requested facets.
 */
export function fetchLibrarySummary({
  ownerId,
  filters,
  facets,
}: FetchLibrarySummaryArgs): Promise<LibrarySummaryResponseDto> {
  const normalized = normalizeLibraryEntriesRequest(
    (filters ?? {}) as LibraryEntriesRequest,
  );
  const normalizedFacets = normalizeFacets(facets);

  return CollectionsEntriesService.librarySummaryControllerFindSummaryV1(
    ownerId,
    normalized.search,
    normalized.status,
    normalized.platformIds,
    normalized.genreIds,
    normalized.collectionIds,
    normalized.notInCollection,
    normalized.isFavorite,
    normalized.hasReview,
    normalized.minRating,
    normalized.includeUnrated,
    normalized.playtimeMinSeconds,
    normalized.playtimeMaxSeconds,
    normalized.releaseYearFrom,
    normalized.releaseYearTo,
    normalized.finishYearFrom,
    normalized.finishYearTo,
    normalized.addedFrom,
    normalized.addedTo,
    normalized.visibility,
    normalized.inCommon,
    filters?.match ?? "all",
    normalizedFacets,
    normalized.gameFilters,
    normalized.hasCustomCover,
  );
}
