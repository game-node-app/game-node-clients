// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import {
  LIBRARY_ENTRY_NAV_CONTEXT_MAX_AGE_MS,
  clearLibraryEntryNavContext,
  consumePendingLibraryScrollY,
  readLibraryEntryNavContext,
  saveLibraryEntryNavContext,
  type LibraryEntryNavContext,
} from "../../../../../../packages/ui/src/components/library/state/libraryEntryNavigation";

const STORAGE_KEY = "gn:library:entry-nav";

function context(
  overrides: Partial<LibraryEntryNavContext> = {},
): LibraryEntryNavContext {
  return {
    ownerId: "owner-1",
    collectionId: "collection-1",
    backLabel: "Favorites",
    backHref: "/library/owner-1?scope=favorites&view=view-1",
    entryIds: ["entry-1", "entry-2", "entry-3"],
    totalCount: 30,
    scrollY: 480,
    savedAt: Date.now(),
    ...overrides,
  };
}

afterEach(() => {
  clearLibraryEntryNavContext();
  window.sessionStorage.clear();
});

it("round-trips the context and resolves the entry position", () => {
  const saved = context();
  saveLibraryEntryNavContext(saved);

  const match = readLibraryEntryNavContext("owner-1", "entry-2");

  expect(match).not.toBeNull();
  expect(match!.context).toEqual(saved);
  expect(match!.index).toBe(1);
});

it("returns -1 when the entry was not part of the loaded list", () => {
  saveLibraryEntryNavContext(context({ entryIds: ["entry-9"] }));

  expect(readLibraryEntryNavContext("owner-1", "entry-1")?.index).toBe(-1);
});

it("ignores a context saved for another library owner", () => {
  saveLibraryEntryNavContext(context());

  expect(readLibraryEntryNavContext("owner-2", "entry-1")).toBeNull();
});

it("drops contexts older than one hour", () => {
  saveLibraryEntryNavContext(
    context({
      savedAt: Date.now() - LIBRARY_ENTRY_NAV_CONTEXT_MAX_AGE_MS - 1,
    }),
  );

  expect(readLibraryEntryNavContext("owner-1", "entry-1")).toBeNull();
  expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
});

it("ignores and clears corrupt payloads", () => {
  window.sessionStorage.setItem(STORAGE_KEY, "{not json");

  expect(readLibraryEntryNavContext("owner-1", "entry-1")).toBeNull();
  expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
});

it("consumes the scroll offset only for the matching listing URL", () => {
  saveLibraryEntryNavContext(context());

  // Query parameter order does not matter.
  expect(
    consumePendingLibraryScrollY(
      "/library/owner-1?view=view-1&scope=favorites",
    ),
  ).toBe(480);
  // Consumed once: the next mount does not scroll again.
  expect(
    consumePendingLibraryScrollY(
      "/library/owner-1?scope=favorites&view=view-1",
    ),
  ).toBeNull();
});

it("keeps the context when the viewer lands on another URL", () => {
  saveLibraryEntryNavContext(context());

  expect(consumePendingLibraryScrollY("/library/owner-1")).toBeNull();
  expect(readLibraryEntryNavContext("owner-1", "entry-1")).not.toBeNull();
});

it("is a no-op without a saved scroll offset", () => {
  saveLibraryEntryNavContext(context({ scrollY: undefined }));

  expect(consumePendingLibraryScrollY(context().backHref)).toBeNull();
});

it("clears the stored context on demand", () => {
  saveLibraryEntryNavContext(context());

  clearLibraryEntryNavContext();

  expect(readLibraryEntryNavContext("owner-1", "entry-1")).toBeNull();
});
