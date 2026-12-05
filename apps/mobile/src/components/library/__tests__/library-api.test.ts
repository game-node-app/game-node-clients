import { afterEach, expect, it, vi } from "vitest";
import {
  CollectionsEntriesService,
  type FindCollectionEntriesOrderBy,
} from "@repo/wrapper/server";
import {
  fetchLibraryEntries,
  fetchLibrarySummary,
  normalizeLibraryEntriesRequest,
  normalizeLibraryOrderBy,
} from "../../../../../../packages/ui/src/components/library/api/libraryApi";
import type { LibraryEntriesRequest } from "../../../../../../packages/ui/src/components/library/api/types";

afterEach(() => {
  vi.restoreAllMocks();
});

function emptyPage() {
  return {
    data: [],
    pagination: { totalItems: 0, totalPages: 1, hasNextPage: false },
  };
}

it("sends every library filter in the generated positional order and one orderBy key", async () => {
  const findSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindAllByLibraryIdV1",
    )
    .mockResolvedValue(emptyPage());

  const request: LibraryEntriesRequest = {
    search: "  zelda  ",
    status: ["playing", "finished"],
    platformIds: [6, 167],
    genreIds: [],
    collectionIds: ["collection-1"],
    notInCollection: true,
    isFavorite: true,
    hasReview: false,
    minRating: 4,
    includeUnrated: true,
    playtimeMinSeconds: 3600,
    playtimeMaxSeconds: 7200,
    releaseYearFrom: 2000,
    releaseYearTo: 2020,
    finishYearFrom: 2021,
    finishYearTo: 2022,
    addedFrom: "2026-01-01T00:00:00.000Z",
    addedTo: "2026-01-31T23:59:59.999Z",
    visibility: ["public", "followers"],
    inCommon: true,
    match: "any",
    orderBy: {
      title: "asc",
      addedDate: "DESC",
    } as FindCollectionEntriesOrderBy,
    gameFilters: { category: [0, 10, 11] },
    hasCustomCover: true,
    offset: 30,
    limit: 20,
  };

  await fetchLibraryEntries({
    scope: "library",
    ownerId: "owner-1",
    request,
  });

  expect(findSpy).toHaveBeenCalledWith(
    "owner-1",
    "zelda",
    ["playing", "finished"],
    [6, 167],
    undefined,
    ["collection-1"],
    true,
    true,
    false,
    4,
    true,
    3600,
    7200,
    2000,
    2020,
    2021,
    2022,
    "2026-01-01T00:00:00.000Z",
    "2026-01-31T23:59:59.999Z",
    ["public", "followers"],
    true,
    "any",
    // Only the first key in the canonical order survives.
    { addedDate: "DESC" },
    { category: [0, 10, 11] },
    true,
    30,
    20,
  );
});

it("always sends an explicit limit and offset", async () => {
  const findSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindAllByLibraryIdV1",
    )
    .mockResolvedValue(emptyPage());

  await fetchLibraryEntries({
    scope: "library",
    ownerId: "owner-1",
    request: { status: ["playing"] },
  });

  const args = findSpy.mock.calls[0];
  expect(args[2]).toEqual(["playing"]);
  expect(args[25]).toBe(0);
  expect(args[26]).toBe(30);
});

it("uses the favorites method for the favorites scope", async () => {
  const favoritesSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindFavoritesByLibraryIdV1",
    )
    .mockResolvedValue(emptyPage());
  const librarySpy = vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByLibraryIdV1",
  );

  await fetchLibraryEntries({
    scope: "favorites",
    ownerId: "owner-1",
    request: {
      orderBy: { addedDate: "desc" },
      limit: 10,
    },
  });

  expect(librarySpy).not.toHaveBeenCalled();
  expect(favoritesSpy).toHaveBeenCalledWith(
    "owner-1",
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    "all",
    { addedDate: "DESC" },
    undefined,
    undefined,
    0,
    10,
  );
});

it("posts the same contract as a body for the collection scope", async () => {
  const collectionSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindAllByCollectionIdV1",
    )
    .mockResolvedValue(emptyPage());

  await fetchLibraryEntries({
    scope: "collection",
    ownerId: "owner-1",
    collectionId: "collection-1",
    request: {
      status: ["playing"],
      match: "any",
      orderBy: { userCustom: "asc" },
      offset: 24,
      limit: 24,
    },
  });

  expect(collectionSpy).toHaveBeenCalledTimes(1);
  const [collectionId, body] = collectionSpy.mock.calls[0];
  expect(collectionId).toBe("collection-1");
  expect(body).toEqual({
    status: ["playing"],
    match: "any",
    orderBy: { userCustom: "ASC" },
    offset: 24,
    limit: 24,
  });
  expect(Object.keys(body.orderBy ?? {})).toHaveLength(1);
});

it("sends the summary filters and the sorted facets in the generated order", async () => {
  const summarySpy = vi
    .spyOn(CollectionsEntriesService, "librarySummaryControllerFindSummaryV1")
    .mockResolvedValue({ total: 3 });

  await fetchLibrarySummary({
    ownerId: "owner-1",
    filters: {
      status: ["playing"],
      match: "any",
    },
    facets: ["platforms", "statuses", "platforms"],
  });

  expect(summarySpy).toHaveBeenCalledWith(
    "owner-1",
    undefined,
    ["playing"],
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    "any",
    ["platforms", "statuses"],
    undefined,
    undefined,
  );
});

it("drops empty filters and keeps exactly one orderBy key", () => {
  const normalized = normalizeLibraryEntriesRequest({
    search: "   ",
    status: [],
    platformIds: [],
    orderBy: { playtime: "desc", title: "ASC" },
    hasReview: false,
  });

  expect(normalized.search).toBeUndefined();
  expect(normalized.status).toBeUndefined();
  expect(normalized.platformIds).toBeUndefined();
  expect(normalized.hasReview).toBe(false);
  expect(normalized.orderBy).toEqual({ title: "ASC" });
  expect(normalizeLibraryOrderBy({})).toBeUndefined();
});
