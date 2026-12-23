import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { PaginatedCaptureFeedResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseInfiniteQueryResult } from "#@/util";
import type { CaptureFeedCriteria } from "../util/captureConstants";
import { DEFAULT_CAPTURE_FEED_CRITERIA } from "../util/captureConstants";
import { CAPTURE_FEED_PAGE_SIZE, capturesKeys } from "./captureQueryKeys";

export interface UseCaptureFeedOptions {
  limit?: number;
  enabled?: boolean;
  /**
   * Asks the server for a full first page. Without it, a page of large upload
   * bursts can hold fewer groups than `limit`; use it when only one page is read.
   */
  fillFirstPage?: boolean;
}

/**
 * Community captures feed grouped by publication (W6). The feed defaults to
 * Community; `following` is an explicit opt-in that needs a signed-in viewer
 * and stays disabled otherwise. The community feed itself is public.
 */
export function useCaptureFeed(
  criteria: CaptureFeedCriteria = DEFAULT_CAPTURE_FEED_CRITERIA,
  options: UseCaptureFeedOptions = {},
): ExtendedUseInfiniteQueryResult<PaginatedCaptureFeedResponseDto> {
  const viewerId = useUserId();
  const queryClient = useQueryClient();
  const limit = options.limit ?? CAPTURE_FEED_PAGE_SIZE;
  const queryKey = capturesKeys.feed(criteria, viewerId, limit);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) =>
        CapturesService.capturesControllerGetFeedV1(
          criteria,
          pageParam ?? undefined,
          options.fillFirstPage && !pageParam ? 0 : undefined,
          limit,
        ),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) =>
        lastPage.hasNextPage && lastPage.nextCursor
          ? lastPage.nextCursor
          : undefined,
      enabled: (options.enabled ?? true) && (criteria === "all" || !!viewerId),
    }),
    queryKey,
    invalidate,
  };
}
