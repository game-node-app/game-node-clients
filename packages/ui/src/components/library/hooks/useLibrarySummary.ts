import { useMemo } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useDebouncedValue } from "@mantine/hooks";
import { LibrarySummaryResponseDto } from "@repo/wrapper/server";
import type { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { fetchLibrarySummary } from "#@/components/library/api/libraryApi";
import type {
  LibrarySummaryFacet,
  LibrarySummaryFilters,
} from "#@/components/library/api/types";

export interface UseLibrarySummaryOptions {
  ownerId: string | undefined;
  /** Listing filters without sort/paging. Omit for library-wide counts. */
  filters?: LibrarySummaryFilters;
  /** Only request the facets currently rendered (each one is a server query). */
  facets?: LibrarySummaryFacet[];
  /** Debounce for the live filter preview (the popover uses ~300 ms). */
  debounceMs?: number;
  enabled?: boolean;
}

/**
 * Counts and facet values for the library screen. Every displayed count comes
 * from here instead of the loaded page. The key includes the filters and the
 * viewer, so hidden libraries and filtered previews never share a cache entry.
 */
export function useLibrarySummary({
  ownerId,
  filters,
  facets,
  debounceMs,
  enabled = true,
}: UseLibrarySummaryOptions): ExtendedUseQueryResult<LibrarySummaryResponseDto> {
  const queryClient = useQueryClient();
  const viewerId = useUserId();

  const facetsKey = facets?.join(",") ?? "";
  const normalizedFacets = useMemo(() => {
    if (facetsKey.length === 0) return undefined;
    return [...new Set(facetsKey.split(","))].sort() as LibrarySummaryFacet[];
  }, [facetsKey]);
  const [debouncedFilters] = useDebouncedValue(filters, debounceMs ?? 0);
  const [debouncedFacets] = useDebouncedValue(
    normalizedFacets,
    debounceMs ?? 0,
  );
  const effectiveFilters = debounceMs ? debouncedFilters : filters;
  const effectiveFacets = debounceMs ? debouncedFacets : normalizedFacets;

  const queryKey = [
    "library",
    "summary",
    ownerId ?? null,
    effectiveFilters ?? null,
    effectiveFacets ?? null,
    viewerId ?? null,
  ];

  return {
    ...useQuery({
      queryKey,
      queryFn: () =>
        fetchLibrarySummary({
          ownerId: ownerId!,
          filters: effectiveFilters,
          facets: effectiveFacets,
        }),
      enabled: enabled && !!ownerId,
      placeholderData: keepPreviousData,
    }),
    queryKey,
    invalidate: () => queryClient.invalidateQueries({ queryKey }),
  };
}
