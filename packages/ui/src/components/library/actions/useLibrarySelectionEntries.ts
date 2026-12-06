import { useEffect, useMemo, useReducer } from "react";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type {
  CollectionEntriesPaginatedResponseDto,
  CollectionEntryListItemDto,
} from "@repo/wrapper/server";

/**
 * Resolves entries by id from the library listing cache. Selections are made
 * from already loaded cards, so the cached pages carry the collection
 * membership the "Add to collection" picker needs (mixed states included)
 * without an extra request.
 */
export function useLibrarySelectionEntries(
  entryIds: string[],
): CollectionEntryListItemDto[] {
  const queryClient = useQueryClient();
  const idsKey = entryIds.join("|");
  const cache = queryClient.getQueryCache();
  // A write invalidates and refetches the listing. Re-read the cache when that
  // happens, otherwise the picker keeps the membership snapshot it read first
  // (checkbox looks unchecked until a remount).
  const [cacheVersion, bumpCacheVersion] = useReducer(
    (version: number) => version + 1,
    0,
  );

  useEffect(
    () =>
      cache.subscribe((event) => {
        if (event.type !== "updated" && event.type !== "removed") return;
        const [root, group] = event.query.queryKey;
        if (root === "library" && group === "entries") bumpCacheVersion();
      }),
    [cache],
  );

  return useMemo(() => {
    if (entryIds.length === 0) return [];

    const wanted = new Set(entryIds);
    const found = new Map<string, CollectionEntryListItemDto>();
    const cachedLists = queryClient.getQueriesData<
      InfiniteData<CollectionEntriesPaginatedResponseDto>
    >({ queryKey: ["library", "entries"] });

    for (const [, data] of cachedLists) {
      for (const page of data?.pages ?? []) {
        for (const entry of page.data ?? []) {
          if (wanted.has(entry.id)) found.set(entry.id, entry);
        }
      }
    }

    return entryIds
      .map((id) => found.get(id))
      .filter((entry): entry is CollectionEntryListItemDto => entry != null);
    // `idsKey` captures every id change; the arrays are recreated by callers.
    // `cacheVersion` only exists to re-read the cache after a listing refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient, idsKey, cacheVersion]);
}
