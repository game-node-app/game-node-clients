import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { PaginatedCaptureCommentsResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import type { ExtendedUseInfiniteQueryResult } from "#@/util";
import { CAPTURE_COMMENTS_PAGE_SIZE, capturesKeys } from "./captureQueryKeys";

export interface UseCaptureCommentsOptions {
  limit?: number;
  enabled?: boolean;
}

/** Paginated comment thread of the viewer. */
export function useCaptureComments(
  captureId: string | null | undefined,
  options: UseCaptureCommentsOptions = {},
): ExtendedUseInfiniteQueryResult<PaginatedCaptureCommentsResponseDto> {
  const queryClient = useQueryClient();
  const limit = options.limit ?? CAPTURE_COMMENTS_PAGE_SIZE;
  const queryKey = capturesKeys.comments(captureId);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) =>
        CapturesService.capturesControllerListCommentsV1(
          captureId!,
          pageParam,
          limit,
        ),
      initialPageParam: 0,
      getNextPageParam: (lastPage, _allPages, lastPageParam) =>
        lastPage.hasNextPage && lastPage.data.length > 0
          ? lastPageParam + lastPage.data.length
          : undefined,
      enabled: (options.enabled ?? true) && !!captureId,
    }),
    queryKey,
    invalidate,
  };
}
