/**
 * Small `sessionStorage` bridge between the library listing and the entry
 * page (`/library/:userId/collection/entry/:id`).
 *
 * A cover/row click stores where the viewer came from (owner, collection,
 * label and href of the back link, the loaded ids and the total), so the entry
 * page can render "All games / collection", "3 of 30" and the previous/next
 * game links without re-deriving the listing. The scroll offset is restored
 * when the viewer comes back to the same listing URL.
 *
 * Every function is SSR-safe: without a `window`/`sessionStorage` they are
 * no-ops, and corrupt or foreign payloads are simply ignored.
 */

const STORAGE_KEY = "gn:library:entry-nav";

/** Contexts older than this are stale (a tab left open for hours). */
export const LIBRARY_ENTRY_NAV_CONTEXT_MAX_AGE_MS = 60 * 60 * 1000;

export interface LibraryEntryNavContext {
  ownerId: string;
  collectionId?: string;
  /** Label of the back link ("All games", a collection name, a status). */
  backLabel: string;
  /** Listing URL the entry page returns to (pathname + query string). */
  backHref: string;
  /** Ids currently loaded in the listing, in display order. */
  entryIds: string[];
  /** Total entries matching the listing (not only the loaded page). */
  totalCount: number;
  /** Scroll offset of the listing when the entry was opened. */
  scrollY?: number;
  /** Epoch milliseconds of the save. */
  savedAt: number;
}

export interface LibraryEntryNavMatch {
  context: LibraryEntryNavContext;
  /** Position of the entry in `entryIds`; `-1` when it was not loaded. */
  index: number;
}

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;

  try {
    return window.sessionStorage ?? null;
  } catch {
    // Storage can throw in private modes / when blocked by the browser.
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null;
}

function parseContext(value: unknown): LibraryEntryNavContext | null {
  if (!isRecord(value)) return null;

  const {
    ownerId,
    collectionId,
    backLabel,
    backHref,
    entryIds,
    totalCount,
    scrollY,
    savedAt,
  } = value;

  if (typeof ownerId !== "string" || ownerId.length === 0) return null;
  if (typeof backLabel !== "string" || typeof backHref !== "string") {
    return null;
  }
  if (!Array.isArray(entryIds)) return null;
  if (!entryIds.every((id): id is string => typeof id === "string")) {
    return null;
  }
  if (typeof totalCount !== "number" || !Number.isFinite(totalCount)) {
    return null;
  }
  if (typeof savedAt !== "number" || !Number.isFinite(savedAt)) return null;

  return {
    ownerId,
    collectionId: typeof collectionId === "string" ? collectionId : undefined,
    backLabel,
    backHref,
    entryIds,
    totalCount,
    scrollY:
      typeof scrollY === "number" && Number.isFinite(scrollY)
        ? scrollY
        : undefined,
    savedAt,
  };
}

/** Stored context, or `null` when absent, corrupt or stale. */
function readStoredContext(): LibraryEntryNavContext | null {
  const storage = getSessionStorage();
  if (storage == null) return null;

  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw == null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    clearLibraryEntryNavContext();
    return null;
  }

  const context = parseContext(parsed);
  if (context == null) {
    clearLibraryEntryNavContext();
    return null;
  }
  if (Date.now() - context.savedAt > LIBRARY_ENTRY_NAV_CONTEXT_MAX_AGE_MS) {
    clearLibraryEntryNavContext();
    return null;
  }

  return context;
}

function normalizeHref(href: string): string {
  const [rawPath = "", rawQuery = ""] = href.split("#")[0].split("?");
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;
  const params = new URLSearchParams(rawQuery);
  const sorted = [...params.entries()].sort(([aKey, aValue], [bKey, bValue]) =>
    aKey === bKey ? aValue.localeCompare(bValue) : aKey.localeCompare(bKey),
  );

  return sorted.length > 0
    ? `${path}?${new URLSearchParams(sorted).toString()}`
    : path;
}

/** Stores the listing context right before navigating to an entry page. */
export function saveLibraryEntryNavContext(
  context: LibraryEntryNavContext,
): void {
  const storage = getSessionStorage();
  if (storage == null) return;

  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...context, savedAt: context.savedAt || Date.now() }),
    );
  } catch {
    // Quota exceeded or storage disabled: navigation still works.
  }
}

/**
 * Context saved for `entryId` inside `ownerId`'s library, with the entry's
 * position in the loaded list. Returns `null` for another owner's context or
 * one older than an hour.
 */
export function readLibraryEntryNavContext(
  ownerId: string,
  entryId: string,
): LibraryEntryNavMatch | null {
  const context = readStoredContext();
  if (context == null || context.ownerId !== ownerId) return null;

  return { context, index: context.entryIds.indexOf(entryId) };
}

/**
 * Scroll offset to restore when the viewer returns to `href`, consuming the
 * stored context so the restore happens only once. Returns `null` when the
 * listing URL does not match or no offset was saved.
 */
export function consumePendingLibraryScrollY(href: string): number | null {
  const context = readStoredContext();
  if (context?.scrollY == null) return null;
  if (normalizeHref(context.backHref) !== normalizeHref(href)) return null;

  clearLibraryEntryNavContext();
  return context.scrollY;
}

/** Removes the stored context (after consuming it or when it is stale). */
export function clearLibraryEntryNavContext(): void {
  const storage = getSessionStorage();
  if (storage == null) return;

  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: nothing else to do when storage is unavailable.
  }
}
