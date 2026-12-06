import { useMemo } from "react";
import {
  CollectionEntriesPaginatedResponseDto,
  CollectionEntryListItemDto,
} from "@repo/wrapper/server";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { ExtendedUseInfiniteQueryResult } from "#@/util/types/ExtendedUseQueryResult";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import {
  fetchLibraryEntries,
  LIBRARY_ENTRIES_DEFAULT_LIMIT,
} from "#@/components/library/api/libraryApi";
import {
  getLibraryScope,
  toLibraryEntriesRequest,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";

export interface UseLibraryEntriesOptions {
  ownerId: string | undefined;
  collectionId?: string;
  query: LibraryQuery;
  /** Page size; the listing contract always needs an explicit limit. */
  limit?: number;
  enabled?: boolean;
}

export type UseLibraryEntriesResult = ExtendedUseInfiniteQueryResult<
  CollectionEntriesPaginatedResponseDto,
  Error
> & {
  /** Entries of every loaded page, in order. */
  entries: CollectionEntryListItemDto[];
  /** Server total for the current filters (not the loaded page). */
  totalItems: number;
};

export function getLibraryEntriesQueryKey({
  ownerId,
  collectionId,
  query,
  limit = LIBRARY_ENTRIES_DEFAULT_LIMIT,
  viewerId,
}: {
  ownerId: string | undefined;
  collectionId?: string;
  query: LibraryQuery;
  limit?: number;
  viewerId: string | undefined;
}) {
  const scope = getLibraryScope(query, collectionId);
  const request = toLibraryEntriesRequest(query, { limit });
  return [
    "library",
    "entries",
    scope,
    ownerId ?? null,
    collectionId ?? null,
    request,
    viewerId ?? null,
  ] as const;
}

/**
 * Infinite listing of the library screen. Page size is always explicit (30 by
 * default) so pagination metadata is correct; the next page starts at
 * `previousOffset + limit`.
 */
export function useLibraryEntries({
  ownerId,
  collectionId,
  query,
  limit = LIBRARY_ENTRIES_DEFAULT_LIMIT,
  enabled = true,
}: UseLibraryEntriesOptions): UseLibraryEntriesResult {
  const queryClient = useQueryClient();
  const viewerId = useUserId();
  const scope = getLibraryScope(query, collectionId);
  const request = toLibraryEntriesRequest(query, { limit });
  const queryKey = [
    ...getLibraryEntriesQueryKey({
      ownerId,
      collectionId,
      query,
      limit,
      viewerId,
    }),
  ];

  const infiniteQuery = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      fetchLibraryEntries({
        scope,
        ownerId: ownerId!,
        collectionId,
        request: { ...request, offset: pageParam },
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.pagination?.hasNextPage ? lastPageParam + limit : undefined,
    enabled: enabled && !!ownerId && (scope !== "collection" || !!collectionId),
    placeholderData: keepPreviousData,
  });

  const entries = useMemo(
    () => infiniteQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [infiniteQuery.data],
  );

  return {
    ...infiniteQuery,
    queryKey,
    invalidate: () => queryClient.invalidateQueries({ queryKey }),
    entries,
    totalItems: infiniteQuery.data?.pages[0]?.pagination?.totalItems ?? 0,
  };
}
