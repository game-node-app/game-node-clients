import { useQuery } from "@tanstack/react-query";
import { FeedService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { FeedPageCriteria } from "./useFeed";

/**
 * Featured games and recent authors, the same on every feed page. The key does
 * not start with "feed": that prefix is patched as a list of pages.
 */
export function useFeedHighlights(criteria: FeedPageCriteria) {
  const viewerId = useUserId();

  return useQuery({
    queryKey: ["feed-highlights", criteria, viewerId ?? null],
    queryFn: () => FeedService.feedControllerGetHighlightsV1(criteria),
  });
}
