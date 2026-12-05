import type {
  BulkCollectionEntriesDto,
  FindCollectionEntriesDto,
} from "@repo/wrapper/server";
import type { LibrarySelection } from "#@/components/library/context/LibraryContext";
import {
  toLibrarySummaryFilters,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";

/**
 * The current filters in the shape the bulk endpoint accepts: no `orderBy`,
 * `limit` or `offset` (they never affect a `filters` selection).
 *
 * The page scope is part of the selection: a favorites view selects only
 * favorites and a collection page selects only that collection, since the bulk
 * endpoint has no `scope` of its own.
 */
export function toLibrarySelectionFilters(
  query: LibraryQuery,
  options: { collectionId?: string } = {},
): FindCollectionEntriesDto {
  const filters = {
    ...toLibrarySummaryFilters(query),
  } as FindCollectionEntriesDto;

  if (options.collectionId != null) {
    filters.collectionIds = [options.collectionId];
  } else if (query.scope === "favorites") {
    filters.isFavorite = true;
  }

  return filters;
}

export interface LibrarySelectionTarget {
  entryIds: string[];
  allMatching: boolean;
  filters: FindCollectionEntriesDto;
}

export type LibrarySelectionAction = BulkCollectionEntriesDto["action"];

/**
 * Selector of `POST /v1/collections-entries/bulk`: explicit ids for an
 * ordinary selection, or the current filters for "Selecionar todos os N".
 * Never sends both, never sends sort/paging with filters.
 */
export function buildLibrarySelectionBulkBody(
  target: LibrarySelectionTarget,
  action: LibrarySelectionAction,
): BulkCollectionEntriesDto {
  if (target.allMatching) {
    return { filters: target.filters, action };
  }

  return { entryIds: [...target.entryIds], action };
}

/** Count shown by the selection bars: all matching, or the explicit ids. */
export function getLibrarySelectionCount(
  selection: LibrarySelection,
  matchingTotal: number | undefined,
): number {
  return selection.allMatching
    ? (matchingTotal ?? 0)
    : selection.entryIds.length;
}
