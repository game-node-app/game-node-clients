import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CollectionEntry,
  FindCollectionEntriesGameFilterDto,
  FindCollectionEntriesOrderBy,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { fetchLibraryEntries } from "#@/components/library/api/libraryApi";
import type { LibraryEntriesRequest } from "#@/components/library/api/types";
import type { LibraryEntryStatus } from "#@/components/library/state/libraryQuery";

export interface UseCollectionEntriesForUserIdProps {
  userId: string | undefined;
  offset?: number;
  limit?: number;
  orderBy?: FindCollectionEntriesOrderBy;
  status?: CollectionEntry.status;
  gameFilters?: FindCollectionEntriesGameFilterDto;
  hasCustomCover?: boolean;
  search?: string;
}

export function useCollectionEntriesForUserId({
  userId,
  offset = 0,
  limit = 20,
  orderBy,
  status,
  gameFilters,
  hasCustomCover,
  search,
}: UseCollectionEntriesForUserIdProps) {
  const viewerId = useUserId();
  const hasSearch = !!search?.trim();

  return useQuery({
    queryKey: [
      "collection-entries",
      "all",
      userId,
      offset,
      limit,
      orderBy,
      gameFilters,
      status,
      ...(hasCustomCover ? [{ hasCustomCover: true }] : []),
      hasSearch ? search : null,
      // Hidden entries are filtered per viewer, so the viewer id belongs to the key.
      viewerId ?? null,
    ],
    queryFn: async () => {
      const request: LibraryEntriesRequest = {
        search: hasSearch ? search : undefined,
        status: status ? [status as unknown as LibraryEntryStatus] : undefined,
        orderBy,
        gameFilters,
        hasCustomCover: hasCustomCover ? true : undefined,
        offset,
        limit,
      };

      return fetchLibraryEntries({
        scope: "library",
        ownerId: userId!,
        request,
      });
    },
    enabled: !!userId,
    placeholderData: keepPreviousData,
  });
}
