import { useMemo } from "react";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { toLibrarySelectionFilters } from "./librarySelectionBulk";

/**
 * Server total matching the current filters, used by "Selecionar todos os N".
 * An explicit `provided` value (the `matchingTotal` prop) wins; otherwise the
 * summary with the current filters is reused from the cache when available.
 */
export function useLibraryMatchingTotal(
  provided: number | undefined,
  enabled: boolean,
): number | undefined {
  const { ownerId, query, collectionId } = useLibrary();
  const filters = useMemo(
    () => toLibrarySelectionFilters(query, { collectionId }),
    [query, collectionId],
  );
  const summary = useLibrarySummary({
    ownerId,
    filters,
    enabled: enabled && provided == null,
  });

  return provided ?? summary.data?.total;
}
