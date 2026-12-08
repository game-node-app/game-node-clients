import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { PaginatedSavedCapturesResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseInfiniteQueryResult } from "#@/util";
import { CAPTURE_PAGE_SIZE, capturesKeys } from "./captureQueryKeys";

export interface UseSavedCapturesOptions {
  limit?: number;
  enabled?: boolean;
}

/**
 * The viewer's private saved captures, newest save first. Visibility is
 * resolved at read time, so the list only holds captures the viewer can still
 * see (public, or followers-only while they follow the author).
 */
export function useSavedCaptures(
  options: UseSavedCapturesOptions = {},
): ExtendedUseInfiniteQueryResult<PaginatedSavedCapturesResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const limit = options.limit ?? CAPTURE_PAGE_SIZE;
  const queryKey = capturesKeys.saved(viewerId, limit);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) =>
        CapturesService.capturesControllerFindSavedV1(
          pageParam ?? undefined,
          limit,
        ),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) =>
        lastPage.hasNextPage && lastPage.nextCursor
          ? lastPage.nextCursor
          : undefined,
      enabled: (options.enabled ?? true) && !!viewerId,
    }),
    queryKey,
    invalidate,
  };
}
