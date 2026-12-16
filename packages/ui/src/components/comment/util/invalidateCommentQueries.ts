import type { QueryClient } from "@tanstack/react-query";

/**
 * Invalidate both comment cache representations for a source: the legacy
 * offset-paginated list and the cursor-paginated list added by review feeds.
 * Their cached data shapes differ, so only invalidation is shared.
 */
export function invalidateCommentSourceQueries(
  queryClient: QueryClient,
  sourceType: string,
  sourceId: string,
) {
  void queryClient.invalidateQueries({
    queryKey: ["comments", sourceType, sourceId],
  });
  void queryClient.invalidateQueries({
    queryKey: ["comments", "cursor", sourceType, sourceId],
  });
  // The comment count on the source's card comes from its statistics.
  void queryClient.invalidateQueries({
    queryKey: ["statistics", sourceType, sourceId],
  });
}
