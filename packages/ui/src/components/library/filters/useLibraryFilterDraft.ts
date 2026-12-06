import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import {
  clearLibraryFilters,
  countActiveLibraryFilters,
  toLibrarySummaryFilters,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";
import type { LibrarySummaryFilters } from "#@/components/library/api/types";
import { normalizeLibraryQueryRanges } from "./filterDraft";

export interface UseLibraryFilterDraftOptions {
  /** Drafts reset to the applied query every time the panel opens. */
  opened: boolean;
}

export interface UseLibraryFilterDraftResult {
  draft: LibraryQuery;
  /** Merges a draft change; any filter edit clears the active saved view. */
  patchDraft: (patch: Partial<LibraryQuery>) => void;
  clearAll: () => void;
  /** Commits the (range-normalized) draft to the URL. */
  apply: () => void;
  /** Server count for the draft filters (debounced 300 ms). */
  previewTotal: number | undefined;
  /** Count of the unfiltered current scope (library, favorites or collection). */
  baseTotal: number | undefined;
  activeFilterCount: number;
  isPreviewLoading: boolean;
}

/**
 * Edit buffer of the filter panel. Groups mutate the draft only; nothing
 * reaches the URL, the listing or the grid until `apply()` runs. The live
 * preview asks the summary for the draft's total with a 300 ms debounce.
 */
export function useLibraryFilterDraft({
  opened,
}: UseLibraryFilterDraftOptions): UseLibraryFilterDraftResult {
  const { ownerId, query, setQuery, scope, collectionId, librarySummary } =
    useLibrary();
  const [draft, setDraft] = useState<LibraryQuery>(query);
  const wasOpened = useRef(false);

  useEffect(() => {
    if (opened && !wasOpened.current) {
      // The URL is the source of truth; a freshly opened panel starts from it.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the draft when the panel opens
      setDraft(query);
    }
    wasOpened.current = opened;
  }, [opened, query]);

  const normalizedDraft = useMemo(
    () => normalizeLibraryQueryRanges(draft),
    [draft],
  );

  const previewFilters = useMemo<LibrarySummaryFilters>(() => {
    const filters = toLibrarySummaryFilters(normalizedDraft);
    // The summary endpoint has no scope parameter: favorites and collection
    // pages reproduce their scope as an extra filter.
    if (scope === "favorites") filters.isFavorite = true;
    if (scope === "collection" && collectionId) {
      filters.collectionIds = [collectionId];
    }
    return filters;
  }, [normalizedDraft, scope, collectionId]);

  const previewQuery = useLibrarySummary({
    ownerId,
    filters: previewFilters,
    debounceMs: 300,
    enabled: opened,
  });

  const baseTotal = useMemo(() => {
    if (scope === "favorites") {
      return librarySummary?.favorites ?? previewQuery.data?.total;
    }
    if (scope === "collection" && collectionId) {
      return (
        librarySummary?.collections?.find(
          (collection) => collection.collectionId === collectionId,
        )?.count ?? previewQuery.data?.total
      );
    }
    return librarySummary?.total;
  }, [scope, collectionId, librarySummary, previewQuery.data?.total]);

  const patchDraft = useCallback((patch: Partial<LibraryQuery>) => {
    setDraft((previous) => {
      const next: LibraryQuery = { ...previous, ...patch };
      const changedSomethingElse = Object.keys(patch).some(
        (key) => key !== "view" && key !== "tab",
      );
      // A manually edited draft no longer matches the saved view that was
      // active when the panel opened.
      if (changedSomethingElse && !("view" in patch)) next.view = undefined;
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setDraft((previous) => clearLibraryFilters(previous));
  }, []);

  const apply = useCallback(() => {
    setQuery(normalizeLibraryQueryRanges(draft));
  }, [draft, setQuery]);

  return {
    draft,
    patchDraft,
    clearAll,
    apply,
    previewTotal: previewQuery.data?.total,
    baseTotal,
    activeFilterCount: countActiveLibraryFilters(draft),
    isPreviewLoading: previewQuery.isFetching,
  };
}
