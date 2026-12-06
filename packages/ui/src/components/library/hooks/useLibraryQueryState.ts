import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "#@/util";
import {
  clearLibraryFilters,
  DEFAULT_LIBRARY_QUERY_DEFAULTS,
  parseLibraryQuery,
  serializeLibraryQuery,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";
import type {
  LibrarySortDirection,
  LibrarySortKey,
} from "#@/components/library/state/presets";

export interface UseLibraryQueryStateOptions {
  /** Sort key used when the URL has none (collections default to custom). */
  defaultSort?: LibrarySortKey;
  /** Direction used when the URL has none. */
  defaultDir?: LibrarySortDirection;
}

export interface UseLibraryQueryStateResult {
  query: LibraryQuery;
  /** Writes the whole query to the URL and to local state. */
  setQuery: (query: LibraryQuery) => void;
  /** Merges a partial update; a manual change clears the active saved view. */
  patchQuery: (patch: Partial<LibraryQuery>) => void;
  /** Clears every filter group, keeping search, sort, grouping and layout. */
  resetFilters: () => void;
  /** The raw commit (replace + shallow + no scroll), exposed for saved views. */
  commitQuery: (query: LibraryQuery) => void;
}

function buildUrl(pathname: string, queryString: string): string {
  if (queryString.length === 0) return pathname.length > 0 ? pathname : "?";
  return `${pathname}?${queryString}`;
}

/**
 * Two-way binding between the URL and the library query. The injected router
 * is the only navigation API (web Next router, mobile Ionic router), so both
 * apps share the exact same URL semantics.
 */
export function useLibraryQueryState(
  options: UseLibraryQueryStateOptions = {},
): UseLibraryQueryStateResult {
  const router = useRouter();
  const defaultSort =
    options.defaultSort ?? DEFAULT_LIBRARY_QUERY_DEFAULTS.sort;
  const defaultDir = options.defaultDir ?? DEFAULT_LIBRARY_QUERY_DEFAULTS.dir;
  const defaults = useMemo(
    () => ({ sort: defaultSort, dir: defaultDir }),
    [defaultSort, defaultDir],
  );

  const queryString = router.query.toString();
  const [query, setLocalQuery] = useState<LibraryQuery>(() =>
    parseLibraryQuery(router.query, defaults),
  );

  useEffect(() => {
    const parsed = parseLibraryQuery(
      new URLSearchParams(queryString),
      defaults,
    );
    // The URL is the external store; local state mirrors it so a patch renders
    // immediately while the router transition is still in flight.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mirror the router URL into local state
    setLocalQuery((previous) =>
      serializeLibraryQuery(previous, defaults) ===
      serializeLibraryQuery(parsed, defaults)
        ? previous
        : parsed,
    );
  }, [queryString, defaults]);

  const commitQuery = useCallback(
    (next: LibraryQuery) => {
      setLocalQuery(next);
      router.push(
        buildUrl(router.pathname, serializeLibraryQuery(next, defaults)),
        { replace: true, shallow: true, scroll: false },
      );
    },
    [router, defaults],
  );

  const setQuery = useCallback(
    (next: LibraryQuery) => {
      commitQuery(next);
    },
    [commitQuery],
  );

  const patchQuery = useCallback(
    (patch: Partial<LibraryQuery>) => {
      const next: LibraryQuery = { ...query, ...patch };
      const changedKeys = Object.keys(patch);
      const changedSomethingElse = changedKeys.some(
        (key) => key !== "view" && key !== "tab",
      );

      // A manual change no longer matches the saved view that produced it.
      if (changedSomethingElse && !("view" in patch)) {
        next.view = undefined;
      }

      commitQuery(next);
    },
    [query, commitQuery],
  );

  const resetFilters = useCallback(() => {
    commitQuery(clearLibraryFilters(query));
  }, [query, commitQuery]);

  return { query, setQuery, patchQuery, resetFilters, commitQuery };
}
