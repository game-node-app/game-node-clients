import { describe, expect, it } from "vitest";
import {
  createLibraryQuery,
  toLibraryEntriesRequest,
} from "../../../../../../packages/ui/src/components/library/state/libraryQuery";
import { LIBRARY_PLAYTIME_PRESETS } from "../../../../../../packages/ui/src/components/library/state/presets";
import {
  getContentTypeSelection,
  normalizeLibraryQueryRanges,
  parseHoursInput,
  parseYearInput,
  secondsToHoursInput,
  setAddedCustomDates,
  setIncludeUnrated,
  setPlaytimeBounds,
  setReleaseYearBounds,
  toggleAddedPreset,
  toggleCollectionFilter,
  toggleContentType,
  toggleGenreFilter,
  togglePlatformFilter,
  togglePlaytimePreset,
  toggleRatingFilter,
  toggleStatusFilter,
  toggleVisibilityFilter,
} from "../../../../../../packages/ui/src/components/library/filters/filterDraft";

describe("library filter draft edits", () => {
  it("toggles statuses, platforms, genres, collections and visibility", () => {
    const query = createLibraryQuery();

    const status = toggleStatusFilter(query, "playing");
    expect(status.status).toEqual(["playing"]);
    expect(toggleStatusFilter({ status: ["playing"] }, "playing").status).toEqual(
      [],
    );

    const platform = togglePlatformFilter(query, 6);
    expect(platform.platformIds).toEqual([6]);
    expect(
      togglePlatformFilter({ platformIds: [6] }, 6).platformIds,
    ).toEqual([]);

    const genre = toggleGenreFilter(query, 12);
    expect(genre.genreIds).toEqual([12]);

    const collection = toggleCollectionFilter(query, "collection-1");
    expect(collection.collectionIds).toEqual(["collection-1"]);

    const visibility = toggleVisibilityFilter(query, "private");
    expect(visibility.visibility).toEqual(["private"]);
  });

  it("toggles the rating preset and the unrated option", () => {
    expect(toggleRatingFilter({ minRating: 4 }, 4)).toEqual({
      minRating: undefined,
    });
    expect(toggleRatingFilter({ minRating: 3 }, 4)).toEqual({ minRating: 4 });
    expect(setIncludeUnrated(true)).toEqual({ includeUnrated: true });
  });

  it("applies and clears playtime presets and converts the free range", () => {
    const query = createLibraryQuery();
    const preset = LIBRARY_PLAYTIME_PRESETS[1];

    expect(togglePlaytimePreset(query, preset)).toEqual({
      playtimeMinSeconds: preset.minSeconds,
      playtimeMaxSeconds: preset.maxSeconds,
    });

    const activeQuery = {
      playtimeMinSeconds: preset.minSeconds,
      playtimeMaxSeconds: preset.maxSeconds,
    };
    expect(togglePlaytimePreset(activeQuery, preset)).toEqual({
      playtimeMinSeconds: undefined,
      playtimeMaxSeconds: undefined,
    });

    expect(parseHoursInput("10")).toBe(36000);
    expect(parseHoursInput("")).toBeUndefined();
    expect(secondsToHoursInput(36000)).toBe("10");
    expect(setPlaytimeBounds(0, 5 * 3600)).toEqual({
      playtimeMinSeconds: 0,
      playtimeMaxSeconds: 18000,
    });
  });

  it("edits the release year range", () => {
    expect(parseYearInput("2010")).toBe(2010);
    expect(parseYearInput("")).toBeUndefined();
    expect(setReleaseYearBounds(2010, 2026)).toEqual({
      releaseYearFrom: 2010,
      releaseYearTo: 2026,
    });
  });

  it("selects and clears the added preset and sets custom dates", () => {
    expect(toggleAddedPreset({ added: undefined }, "30d")).toEqual({
      added: "30d",
      addedFrom: undefined,
      addedTo: undefined,
    });
    expect(toggleAddedPreset({ added: "30d" }, "30d")).toEqual({
      added: undefined,
      addedFrom: undefined,
      addedTo: undefined,
    });
    expect(setAddedCustomDates("2026-01-01", "2026-02-01")).toEqual({
      added: "custom",
      addedFrom: "2026-01-01",
      addedTo: "2026-02-01",
    });
  });

  it("maps content types to the server default and keeps one type selected", () => {
    const query = createLibraryQuery();
    expect(getContentTypeSelection(query)).toEqual(["main", "remake"]);

    const withoutMain = toggleContentType(query, "main");
    expect(withoutMain.types).toEqual(["remake"]);

    const withDlc = toggleContentType(
      { types: ["remake"] },
      "dlc",
    );
    expect(withDlc.types).toEqual(["dlc", "remake"]);

    // Returning to the default set removes `types` so the server default applies.
    expect(
      toggleContentType({ types: ["main"] }, "remake").types,
    ).toBeUndefined();
  });

  it("normalizes inverted ranges before a request and keeps match=any", () => {
    const normalized = normalizeLibraryQueryRanges({
      ...createLibraryQuery(),
      playtimeMinSeconds: 72000,
      playtimeMaxSeconds: 36000,
      releaseYearFrom: 2026,
      releaseYearTo: 2010,
      added: "custom",
      addedFrom: "2026-05-01",
      addedTo: "2026-01-01",
      match: "any",
    });

    expect(normalized.playtimeMinSeconds).toBe(36000);
    expect(normalized.playtimeMaxSeconds).toBe(72000);
    expect(normalized.releaseYearFrom).toBe(2010);
    expect(normalized.releaseYearTo).toBe(2026);
    expect(normalized.addedFrom).toBe("2026-01-01");
    expect(normalized.addedTo).toBe("2026-05-01");
    expect(toLibraryEntriesRequest(normalized).match).toBe("any");
  });
});
