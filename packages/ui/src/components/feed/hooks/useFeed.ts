import { useInfiniteQuery, useQueryClient, infiniteQueryOptions } from "@tanstack/react-query";
import { FeedService, type FeedResponseDto } from "@repo/wrapper/server";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseInfiniteQueryResult } from "#@/util";

export type FeedPageCriteria = "all" | "following";

export const FEED_PAGE_SIZE = 10;

const FEED_POST_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A post id from a URL, only when it is a UUID. */
export function parseFeedPostId(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return FEED_POST_ID_PATTERN.test(trimmed) ? trimmed : undefined;
}

export interface FeedQueryKeyParams {
  criteria?: FeedPageCriteria;
  userId?: string | null;
  postId?: string | null;
}

export interface FeedOptionsParams extends FeedQueryKeyParams {
  limit?: number;
}

/**
 * Hierarchical feed key. The viewer id is part of the key so signing in or out
 * never reuses the previous viewer's cache; `null` (not `undefined`) keeps keys
 * JSON-serialisable for SSR dehydration.
 */
export function getFeedQueryKey({
  criteria = "all",
  userId = null,
  postId = null,
}: FeedQueryKeyParams): [string, FeedPageCriteria, string | null, string | null] {
  return ["feed", criteria, userId ?? null, postId ?? null];
}

export const feedKeys = {
  all: ["feed"] as const,
  list: (params: FeedQueryKeyParams = {}) => getFeedQueryKey(params),
};

/**
 * Infinite query options for `GET /v1/feed`, usable with
 * `queryClient.prefetchInfiniteQuery(feedOptions({...}))` on the server and by
 * `useFeed` on the client (same serialisable key).
 */
export function feedOptions({
  criteria = "all",
  userId = null,
  postId = null,
  limit = FEED_PAGE_SIZE,
}: FeedOptionsParams = {}) {
  return infiniteQueryOptions({
    queryKey: getFeedQueryKey({ criteria, userId, postId }),
    queryFn: ({ pageParam }) =>
      FeedService.feedControllerGetFeedV1(
        criteria,
        limit,
        pageParam ?? undefined,
        postId ?? undefined,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage: FeedResponseDto) =>
      lastPage.hasNextPage && lastPage.nextCursor
        ? lastPage.nextCursor
        : undefined,
    staleTime: 60_000,
  });
}

export interface UseFeedOptions {
  postId?: string | null;
  limit?: number;
  enabled?: boolean;
  /** Explicit viewer for prefetch parity; defaults to the session user. */
  userId?: string | null;
}

export function useFeed(
  criteria: FeedPageCriteria = "all",
  options: UseFeedOptions = {},
): ExtendedUseInfiniteQueryResult<FeedResponseDto> {
  const { isPending: sessionPending } = authClient.useSession();
  const sessionUserId = useUserId();
  const queryClient = useQueryClient();
  const usesSessionUser = options.userId === undefined;
  const userId = usesSessionUser ? sessionUserId : options.userId;
  const postId = options.postId ?? null;
  const limit = options.limit ?? FEED_PAGE_SIZE;
  const queryKey = getFeedQueryKey({ criteria, userId, postId });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: feedKeys.all });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) =>
        FeedService.feedControllerGetFeedV1(
          criteria,
          limit,
          pageParam ?? undefined,
          postId ?? undefined,
        ),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage: FeedResponseDto) =>
        lastPage.hasNextPage && lastPage.nextCursor
          ? lastPage.nextCursor
          : undefined,
      staleTime: 60_000,
      enabled:
        (options.enabled ?? true) &&
        (!usesSessionUser || !sessionPending) &&
        (criteria === "all" || !!sessionUserId),
    }),
    queryKey,
    invalidate,
  };
}
