import { FeedService } from "@repo/wrapper/server";
import { useInfiniteQuery } from "@tanstack/react-query";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { FEED_PAGE_SIZE } from "./useFeed";

export interface PostListFilter {
  gameId?: number;
  profileUserId?: string;
}

/**
 * Posts of a game or a profile. The key starts like the feed's (`"feed"`, then
 * the viewer third), so likes, comments, removals and new posts update both.
 */
export function usePostList({ gameId, profileUserId }: PostListFilter) {
  const { isPending: sessionPending } = authClient.useSession();
  const userId = useUserId();

  return useInfiniteQuery({
    queryKey: [
      "feed",
      "posts",
      userId ?? null,
      { gameId: gameId ?? null, profileUserId: profileUserId ?? null },
    ],
    queryFn: ({ pageParam }) =>
      FeedService.feedControllerGetPostsV1(
        FEED_PAGE_SIZE,
        pageParam ?? undefined,
        gameId,
        profileUserId,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: !sessionPending,
  });
}
