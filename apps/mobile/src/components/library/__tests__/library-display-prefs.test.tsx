// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  LIBRARY_DISPLAY_PREFS_STORAGE_KEYS,
  LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS,
  LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS,
  sanitizeLibraryGridDisplayPrefs,
  sanitizeLibraryTableDisplayPrefs,
} from "../../../../../../packages/ui/src/components/library/state/displayPrefs";
import { useLibraryDisplayPrefs } from "../../../../../../packages/ui/src/components/library/hooks/useLibraryDisplayPrefs";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

it("restores per-layout preferences from localStorage after mount", async () => {
  window.localStorage.setItem(
    LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid,
    JSON.stringify({
      coverSize: "l",
      density: "compact",
      mobileColumns: 4,
      cover: { rating: false, status: true },
    }),
  );
  window.localStorage.setItem(
    LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table,
    JSON.stringify({
      columns: ["rating", "status"],
      hiddenColumns: ["rating"],
    }),
  );

  const { result } = renderHook(() => useLibraryDisplayPrefs());

  await waitFor(() => expect(result.current.grid.coverSize).toBe("l"));
  expect(result.current.grid.density).toBe("compact");
  expect(result.current.grid.mobileColumns).toBe(4);
  expect(result.current.grid.cover.rating).toBe(false);
  expect(result.current.grid.cover.status).toBe(true);
  expect(result.current.grid.cover.title).toBe(
    LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS.cover.title,
  );

  expect(result.current.table.columns[0]).toBe("rating");
  expect(result.current.table.columns[1]).toBe("status");
  expect(result.current.table.hiddenColumns).toEqual(["rating"]);
});

it("persists patches per layout and keeps the nested cover object", async () => {
  const { result } = renderHook(() => useLibraryDisplayPrefs());

  act(() => {
    result.current.patchGridPrefs({
      coverSize: "xl",
      cover: { status: true },
    });
  });

  expect(result.current.grid.coverSize).toBe("xl");
  expect(result.current.grid.cover.status).toBe(true);
  expect(result.current.grid.cover.rating).toBe(
    LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS.cover.rating,
  );

  const stored = JSON.parse(
    window.localStorage.getItem(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid)!,
  );
  expect(stored.coverSize).toBe("xl");
  expect(stored.cover.status).toBe(true);

  act(() => {
    result.current.patchTablePrefs({ hiddenColumns: ["visibility"] });
  });
  const storedTable = JSON.parse(
    window.localStorage.getItem(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table)!,
  );
  expect(storedTable.hiddenColumns).toEqual(["visibility"]);
  expect(result.current.table.columns).toEqual(
    LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS.columns,
  );
});

it("restores the defaults of one layout and leaves the other alone", async () => {
  const { result } = renderHook(() => useLibraryDisplayPrefs());

  act(() => {
    result.current.patchGridPrefs({ coverSize: "s" });
    result.current.patchTablePrefs({ hiddenColumns: ["rating"] });
  });
  expect(
    window.localStorage.getItem(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid),
  ).toBeTruthy();
  expect(
    window.localStorage.getItem(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table),
  ).toBeTruthy();

  act(() => {
    result.current.reset("grid");
  });

  expect(result.current.grid).toEqual(LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS);
  expect(result.current.table.hiddenColumns).toEqual(["rating"]);
  expect(
    window.localStorage.getItem(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid),
  ).toBeNull();
  expect(
    window.localStorage.getItem(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table),
  ).toBeTruthy();

  act(() => {
    result.current.reset();
  });
  expect(result.current.table).toEqual(LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS);
});

it("falls back to defaults for malformed storage and failing localStorage", async () => {
  window.localStorage.setItem(
    LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid,
    "{not json",
  );

  const first = renderHook(() => useLibraryDisplayPrefs());
  await waitFor(() =>
    expect(first.result.current.grid).toEqual(
      LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS,
    ),
  );
  first.unmount();

  vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
    throw new Error("storage disabled");
  });
  const second = renderHook(() => useLibraryDisplayPrefs());
  await waitFor(() =>
    expect(second.result.current.grid).toEqual(
      LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS,
    ),
  );
  expect(second.result.current.table).toEqual(
    LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS,
  );
});

it("sanitizes unknown and outdated values", () => {
  expect(
    sanitizeLibraryGridDisplayPrefs({ coverSize: "huge", mobileColumns: 7 }),
  ).toEqual(LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS);

  const table = sanitizeLibraryTableDisplayPrefs({
    columns: ["status", "status", "nope", "rating"],
    hiddenColumns: ["rating", "nope"],
  });
  expect(table.columns.slice(0, 4)).toEqual([
    "status",
    "rating",
    "platforms",
    "playtime",
  ]);
  // No known column is lost when a stored order is partial.
  expect(new Set(table.columns).size).toBe(table.columns.length);
  expect(table.columns).toHaveLength(
    LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS.columns.length,
  );
  expect(table.hiddenColumns).toEqual(["rating"]);
});
