import { expect, it } from "vitest";
import dayjs from "dayjs";
import {
  clearLibraryFilters,
  countActiveLibraryFilters,
  createLibraryQuery,
  getActiveLibraryFilterChips,
  getLibraryScope,
  parseLibraryQuery,
  resolveLibraryAddedRange,
  sanitizeSavedViewQuery,
  serializeLibraryQuery,
  toLibraryEntriesRequest,
  toLibrarySummaryFilters,
  COLLECTION_LIBRARY_QUERY_DEFAULTS,
  LIBRARY_ENTRY_STATUSES,
  type LibraryQuery,
} from "../../../../../../packages/ui/src/components/library/state/libraryQuery";
import { getLibraryContentTypeCategories } from "../../../../../../packages/ui/src/components/library/state/contentTypes";

function parse(query: string): LibraryQuery {
  return parseLibraryQuery(new URLSearchParams(query));
}

it("round-trips a full query through the URL schema", () => {
  const full: LibraryQuery = {
    ...createLibraryQuery(),
    search: "elden",
    status: [...LIBRARY_ENTRY_STATUSES],
    platformIds: [6, 167],
    genreIds: [12],
    collectionIds: ["c1", "c2"],
    notInCollection: true,
    isFavorite: true,
    hasCustomCover: true,
    hasReview: false,
    includeUnrated: true,
    minRating: 4,
    playtimeMinSeconds: 18000,
    playtimeMaxSeconds: 72000,
    releaseYearFrom: 2000,
    releaseYearTo: 2020,
    finishYearFrom: 2021,
    finishYearTo: 2022,
    added: "custom",
    addedFrom: "2026-01-01",
    addedTo: "2026-02-01",
    visibility: ["public", "private"],
    types: ["main", "dlc"],
    inCommon: true,
    match: "any",
    sort: "playtime",
    dir: "asc",
    group: "status",
    layout: "table",
    scope: "favorites",
    view: "view-1",
    tab: "collections",
  };

  const serialized = serializeLibraryQuery(full);
  const parsed = parse(serialized);
  expect(parsed).toEqual(full);
  expect(serializeLibraryQuery(parsed)).toBe(serialized);
});

it("ignores unknown parameters and invalid values", () => {
  const parsed = parse(
    "foo=bar&status=nope,playing&platformIds=6,x&minRating=9&group=nope&match=nope&layout=nope&sort=nope&dir=sideways",
  );

  expect(parsed.status).toEqual(["playing"]);
  expect(parsed.platformIds).toEqual([6]);
  expect(parsed.minRating).toBeUndefined();
  expect(parsed.group).toBeUndefined();
  expect(parsed.match).toBe("all");
  expect(parsed.layout).toBe("grid");
  expect(parsed.sort).toBe("addedDate");
  expect(parsed.dir).toBe("desc");
});

it("falls back from userCustom outside a collection and accepts it inside", () => {
  expect(parse("sort=userCustom&dir=desc").sort).toBe("addedDate");
  expect(parse("sort=userCustom&dir=desc").dir).toBe("desc");

  const collectionQuery = parseLibraryQuery(
    new URLSearchParams("sort=userCustom"),
    COLLECTION_LIBRARY_QUERY_DEFAULTS,
  );
  expect(collectionQuery.sort).toBe("userCustom");
  expect(collectionQuery.dir).toBe("asc");

  expect(
    parseLibraryQuery(
      new URLSearchParams("sort=nope&dir=asc"),
      COLLECTION_LIBRARY_QUERY_DEFAULTS,
    ).sort,
  ).toBe("userCustom");
});

it("accepts repeated and comma-separated lists and normalizes ranges", () => {
  const parsed = parse(
    "status=playing&status=finished&platformIds=6,167&releaseYearFrom=2020&releaseYearTo=2010",
  );

  expect(parsed.status).toEqual(["playing", "finished"]);
  expect(parsed.platformIds).toEqual([6, 167]);
  expect(parsed.releaseYearFrom).toBe(2010);
  expect(parsed.releaseYearTo).toBe(2020);
});

it("builds exactly one orderBy key in the request", () => {
  const request = toLibraryEntriesRequest(
    { ...createLibraryQuery(), sort: "rating", dir: "asc" },
    { offset: 30, limit: 30 },
  );

  expect(request.orderBy).toEqual({ rating: "ASC" });
  expect(Object.keys(request.orderBy ?? {})).toHaveLength(1);
  expect(request.offset).toBe(30);
  expect(request.limit).toBe(30);
});

it("turns added presets into dates only when the request is built", () => {
  const now = new Date("2026-12-05T12:00:00.000Z");
  const query: LibraryQuery = { ...createLibraryQuery(), added: "30d" };

  expect(serializeLibraryQuery(query)).toContain("added=30d");
  expect(serializeLibraryQuery(query)).not.toContain("addedFrom");

  const range = resolveLibraryAddedRange(query, now);
  expect(range.from).toBe(
    dayjs(now).subtract(30, "day").startOf("day").toISOString(),
  );
  expect(range.to).toBe(now.toISOString());

  const custom: LibraryQuery = {
    ...createLibraryQuery(),
    added: "custom",
    addedFrom: "2026-01-02",
    addedTo: "2026-03-04",
  };
  expect(resolveLibraryAddedRange(custom, now)).toEqual({
    from: dayjs("2026-01-02").startOf("day").toISOString(),
    to: dayjs("2026-03-04").endOf("day").toISOString(),
  });
  expect(toLibraryEntriesRequest(custom).addedFrom).toBe(
    dayjs("2026-01-02").startOf("day").toISOString(),
  );
});

it("omits gameFilters when types is absent and expands groups otherwise", () => {
  const defaults = createLibraryQuery();
  expect(toLibraryEntriesRequest(defaults).gameFilters).toBeUndefined();

  // The default group set never goes to the URL nor to gameFilters.
  const defaultTypes: LibraryQuery = {
    ...defaults,
    types: ["main", "remake"],
  };
  expect(serializeLibraryQuery(defaultTypes)).not.toContain("types");
  expect(toLibraryEntriesRequest(defaultTypes).gameFilters).toBeUndefined();

  const dlc: LibraryQuery = { ...defaults, types: ["dlc"] };
  expect(serializeLibraryQuery(dlc)).toContain("types=dlc");
  expect(toLibraryEntriesRequest(dlc).gameFilters).toEqual({
    category: [1, 2, 4, 6, 7],
  });
  expect(getLibraryContentTypeCategories(["main", "bundle"])).toEqual([
    0, 3, 10, 11, 13,
  ]);
});

it("removes one filter group per chip and counts them", () => {
  const query: LibraryQuery = {
    ...createLibraryQuery(),
    status: ["playing"],
    platformIds: [6],
    minRating: 4,
  };
  const chips = getActiveLibraryFilterChips(query);

  expect(chips.map((chip) => chip.key)).toEqual([
    "status",
    "platform",
    "rating",
  ]);
  expect(countActiveLibraryFilters(query)).toBe(3);

  const statusChip = chips.find((chip) => chip.key === "status");
  expect(statusChip?.clear).toEqual({ status: [] });

  const cleared: LibraryQuery = {
    ...query,
    status: [],
    platformIds: [],
    minRating: undefined,
  };
  expect(countActiveLibraryFilters(cleared)).toBe(0);
});

it("clears filters but keeps search, sort, layout and scope", () => {
  const query: LibraryQuery = {
    ...createLibraryQuery(),
    search: "elden",
    status: ["playing"],
    minRating: 4,
    sort: "title",
    dir: "asc",
    layout: "table",
    scope: "favorites",
    view: "view-1",
  };

  const cleared = clearLibraryFilters(query);
  expect(cleared.search).toBe("elden");
  expect(cleared.sort).toBe("title");
  expect(cleared.layout).toBe("table");
  expect(cleared.scope).toBe("favorites");
  expect(cleared.status).toEqual([]);
  expect(cleared.minRating).toBeUndefined();
  // A manual filter change no longer matches the saved view.
  expect(cleared.view).toBeUndefined();
});

it("sanitizes a saved view query and strips session-only parameters", () => {
  const sanitized = sanitizeSavedViewQuery(
    "?foo=1&sort=title&dir=asc&orderBy[title]=ASC&view=view-1&tab=collections",
  );

  expect(sanitized).toBe("sort=title&dir=asc");
  expect(sanitizeSavedViewQuery("types=main,remake")).toBe("");
});

it("derives the scope and keeps the summary without sort/paging", () => {
  expect(getLibraryScope({ scope: undefined })).toBe("library");
  expect(getLibraryScope({ scope: "favorites" })).toBe("favorites");
  expect(getLibraryScope({ scope: "favorites" }, "c1")).toBe("collection");

  const query: LibraryQuery = {
    ...createLibraryQuery(),
    status: ["playing"],
    sort: "title",
    dir: "asc",
  };
  const filters = toLibrarySummaryFilters(query);
  expect(filters).not.toHaveProperty("orderBy");
  expect(filters).not.toHaveProperty("offset");
  expect(filters).not.toHaveProperty("limit");
  expect(filters.status).toEqual(["playing"]);
});

it("serializes the empty query to an empty string and orders statuses", () => {
  expect(serializeLibraryQuery(createLibraryQuery())).toBe("");

  const withDefaults = serializeLibraryQuery({
    ...createLibraryQuery(),
    status: ["finished", "playing"],
  });
  expect(withDefaults).toBe("status=playing,finished");
});
