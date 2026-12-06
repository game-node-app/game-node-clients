import { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";
import {
  CollectionEntriesPaginatedResponseDto,
  type FindCollectionEntriesForCollectionIdDto,
} from "@repo/wrapper/server";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { fetchLibraryEntries } from "#@/components/library/api/libraryApi";
import type { LibraryEntriesRequest } from "#@/components/library/api/types";

interface UseCollectionEntriesForCollectionIdProps
  extends FindCollectionEntriesForCollectionIdDto {
  collectionId: string;
}

/**
 * Returns a list of collection entries for the current user based on a collection id.
 * Automatically aggregates games.
 */
export function useCollectionEntriesForCollectionId({
  collectionId,
  limit,
  offset,
  orderBy,
  status,
  gameFilters,
  hasCustomCover,
  search,
}: UseCollectionEntriesForCollectionIdProps): ExtendedUseQueryResult<
  CollectionEntriesPaginatedResponseDto | undefined
> {
  const queryClient = useQueryClient();
  const viewerId = useUserId();
  const hasSearch = !!search?.trim();
  const queryKey = [
    "collection-entries",
    collectionId,
    offset,
    limit,
    orderBy,
    status,
    gameFilters,
    ...(hasCustomCover ? [{ hasCustomCover: true }] : []),
    hasSearch ? search : null,
    // Entries of a collection are filtered per viewer (private entries/lists).
    viewerId ?? null,
  ];
  const invalidate = () => {
    queryClient.invalidateQueries({
      queryKey: [queryKey[0]],
    });
  };

  return {
    ...useQuery({
      queryKey,
      queryFn: async () => {
        const request: LibraryEntriesRequest = {
          offset,
          limit,
          orderBy,
          status,
          gameFilters,
          search: hasSearch ? search : undefined,
          hasCustomCover: hasCustomCover ? true : undefined,
        };

        return fetchLibraryEntries({
          scope: "collection",
          ownerId: viewerId ?? "",
          collectionId,
          request,
        });
      },
      enabled: !!collectionId,
      placeholderData: keepPreviousData,
    }),
    queryKey,
    invalidate,
  };
}
