import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ApiError,
  ImporterPaginatedResponseDto,
  ImporterService,
} from "@repo/wrapper/server";
import type {
  ExtendedUseInfiniteQueryResult,
  ExtendedUseQueryResult,
} from "#@/util/types/ExtendedUseQueryResult";
import {
  isPrivateLibraryError,
  type ImporterOrderBy,
} from "#@/components/importer/util/importerFormat";

export const EMPTY_IMPORTER_ENTRIES_RESPONSE: ImporterPaginatedResponseDto = {
  data: [],
  pagination: {
    totalItems: 0,
    totalPages: 0,
    hasNextPage: false,
  },
};

export const IMPORTER_INFINITE_PAGE_SIZE = 50;

function isNotFoundApiError(err: unknown): boolean {
  return (
    (err instanceof ApiError ||
      (typeof err === "object" &&
        err !== null &&
        "name" in err &&
        err.name === "ApiError")) &&
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    err.status === 404
  );
}

interface Props {
  source: string;
  excludeInLibrary?: boolean;
  limit?: number;
  offset?: number;
  search?: string;
  orderBy?: ImporterOrderBy;
}

export function useImporterEntries({
  source,
  excludeInLibrary = true,
  offset,
  limit,
  search,
  orderBy,
}: Props): ExtendedUseQueryResult<ImporterPaginatedResponseDto> {
  const queryClient = useQueryClient();
  const queryKey = [
    "importer",
    "entries",
    "unprocessed",
    source,
    excludeInLibrary,
    offset,
    limit,
    search,
    ...(orderBy !== undefined ? [orderBy] : []),
  ];
  const invalidate = () => {
    queryClient.invalidateQueries({
      queryKey: queryKey.slice(0, 4),
    });
  };
  return {
    ...useQuery({
      queryKey: queryKey,
      queryFn: async () => {
        try {
          // Keep the legacy five-argument call when no explicit ordering is
          // requested so existing consumers and tests stay untouched.
          if (orderBy !== undefined) {
            return await ImporterService.importerControllerFindUnprocessedEntriesV1(
              source,
              excludeInLibrary,
              limit,
              offset,
              search,
              orderBy,
            );
          }

          return await ImporterService.importerControllerFindUnprocessedEntriesV1(
            source,
            excludeInLibrary,
            limit,
            offset,
            search,
          );
        } catch (err: unknown) {
          if (isNotFoundApiError(err)) {
            return EMPTY_IMPORTER_ENTRIES_RESPONSE;
          }
          throw err;
        }
      },
      enabled: source != undefined,
      retry: 1,
    }),
    queryKey,
    invalidate,
  };
}

interface InfiniteProps {
  source: string;
  excludeInLibrary?: boolean;
  limit?: number;
  search?: string;
  orderBy?: ImporterOrderBy;
  enabled?: boolean;
}

/**
 * Infinite importer queue used by the redesigned Web/Mobile screens. A 404 is
 * the source's "nothing discovered yet" answer and renders as an empty page;
 * a private library (400 `LIBRARY_PRIVATE`) and server failures surface as
 * real query errors so the screens can explain them.
 */
export function useInfiniteImporterEntries({
  source,
  search,
  orderBy,
  excludeInLibrary = false,
  limit = IMPORTER_INFINITE_PAGE_SIZE,
  enabled = true,
}: InfiniteProps): ExtendedUseInfiniteQueryResult<ImporterPaginatedResponseDto> {
  const queryClient = useQueryClient();
  const queryKey = [
    "importer",
    "entries",
    "infinite",
    source,
    excludeInLibrary,
    search ?? null,
    orderBy ?? null,
  ];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: async ({ pageParam }) => {
        try {
          return await ImporterService.importerControllerFindUnprocessedEntriesV1(
            source,
            excludeInLibrary,
            limit,
            pageParam,
            search || undefined,
            orderBy,
          );
        } catch (err: unknown) {
          if (isNotFoundApiError(err)) {
            return EMPTY_IMPORTER_ENTRIES_RESPONSE;
          }

          throw err;
        }
      },
      initialPageParam: 0,
      getNextPageParam: (lastPage, allPages) =>
        lastPage.pagination?.hasNextPage ? allPages.length * limit : undefined,
      placeholderData: keepPreviousData,
      retry: (failureCount, error) =>
        !isPrivateLibraryError(error) && failureCount < 1,
      enabled,
    }),
    queryKey,
    invalidate,
  };
}
