import type {
  CaptureFeedGroupDto,
  CaptureResponseDto,
  FeedItemDto,
  FeedPostDto,
  FeedResponseDto,
} from "@repo/wrapper/server";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";

export type FeedInfiniteData = InfiniteData<FeedResponseDto, string | null>;

/** Returns `true` when the HTML has something visible (text or an image). */
function hasPostContent(content: string | null | undefined): boolean {
  const html = content ?? "";
  if (/<img\b/i.test(html)) return true;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 0;
}

/**
 * Patches the cached feed entries of one viewer only. The viewer id is part of
 * the feed key, so an anonymous or previous viewer entry is never touched.
 */
function updateFeedData(
  queryClient: QueryClient,
  viewerId: string | null,
  updater: (data: FeedInfiniteData) => FeedInfiniteData,
): void {
  queryClient.setQueriesData<FeedInfiniteData>(
    {
      predicate: (query) =>
        query.queryKey[0] === "feed" &&
        (query.queryKey[2] ?? null) === viewerId,
    },
    (data) => (data ? updater(data) : data),
  );
}

function mapFeedItems(
  data: FeedInfiniteData,
  mapper: (items: FeedItemDto[]) => FeedItemDto[],
): FeedInfiniteData {
  let changed = false;
  const pages = data.pages.map((page) => {
    const next = mapper(page.data);
    if (next === page.data) return page;
    changed = true;
    return { ...page, data: next };
  });
  return changed ? { ...data, pages } : data;
}

/** Adds a delta to a capture's comment count inside the viewer's loaded feed pages. */
export function patchFeedCaptureComments(
  queryClient: QueryClient,
  captureId: string,
  delta: number,
  viewerId: string | null,
): void {
  const patchCapture = (capture: CaptureResponseDto) => {
    if (capture.id !== captureId) return capture;
    return {
      ...capture,
      commentsCount: Math.max(0, capture.commentsCount + delta),
    };
  };

  updateFeedData(queryClient, viewerId, (data) =>
    mapFeedItems(data, (items) => {
      let changed = false;
      const next = items.map((item) => {
        if (item.type === "captures" && item.captureGroup) {
          const captures = item.captureGroup.captures.map(patchCapture);
          if (captures.every((capture, index) => capture === item.captureGroup!.captures[index])) {
            return item;
          }
          changed = true;
          return {
            ...item,
            captureGroup: { ...item.captureGroup, captures },
          };
        }
        if (item.type === "post" && item.post) {
          const captures = item.post.captures.map(patchCapture);
          if (captures.every((capture, index) => capture === item.post!.captures[index])) {
            return item;
          }
          changed = true;
          return { ...item, post: { ...item.post, captures } };
        }
        return item;
      });
      return changed ? next : items;
    }),
  );
}

/** Keeps a post's like/comment counters in sync with the statistics query. */
export function patchFeedPostStatistics(
  queryClient: QueryClient,
  postId: string,
  patch: Partial<Pick<FeedPostDto, "likesCount" | "isLiked" | "commentsCount">>,
  viewerId: string | null,
): void {
  updateFeedData(queryClient, viewerId, (data) =>
    mapFeedItems(data, (items) => {
      let changed = false;
      const next = items.map((item) => {
        if (item.type !== "post" || !item.post || item.post.id !== postId) {
          return item;
        }
        const post = item.post;
        const likesCount = patch.likesCount ?? post.likesCount;
        const isLiked = patch.isLiked ?? post.isLiked;
        const commentsCount = patch.commentsCount ?? post.commentsCount;
        if (
          likesCount === post.likesCount &&
          isLiked === post.isLiked &&
          commentsCount === post.commentsCount
        ) {
          return item;
        }
        changed = true;
        return {
          ...item,
          post: { ...post, likesCount, isLiked, commentsCount },
        };
      });
      return changed ? next : items;
    }),
  );
}

/** Removes a post item from the viewer's cached feed pages. */
export function removePostFromFeedQueries(
  queryClient: QueryClient,
  postId: string,
  viewerId: string | null,
): void {
  updateFeedData(queryClient, viewerId, (data) =>
    mapFeedItems(data, (items) => {
      const next = items.filter(
        (item) => !(item.type === "post" && item.post?.id === postId),
      );
      return next.length === items.length ? items : next;
    }),
  );
}

function withoutCapture(
  captures: CaptureResponseDto[],
  captureId: string,
) {
  const next = captures.filter((capture) => capture.id !== captureId);
  return next.length === captures.length ? captures : next;
}

/**
 * Drops a deleted capture from the viewer's feed: it disappears from post
 * mosaics and capture groups; groups that become empty and text-less posts
 * that lose their last capture disappear as items.
 */
export function removeCaptureFromFeedQueries(
  queryClient: QueryClient,
  captureId: string,
  viewerId: string | null,
): void {
  updateFeedData(queryClient, viewerId, (data) =>
    mapFeedItems(data, (items) => {
      let changed = false;
      const next: FeedItemDto[] = [];
      for (const item of items) {
        if (item.type === "captures" && item.captureGroup) {
          const captures = withoutCapture(item.captureGroup.captures, captureId);
          if (captures === item.captureGroup.captures) {
            next.push(item);
            continue;
          }
          changed = true;
          if (captures.length === 0) continue;
          next.push({
            ...item,
            captureGroup: {
              ...(item.captureGroup as CaptureFeedGroupDto),
              captures,
            },
          });
          continue;
        }
        if (item.type === "post" && item.post) {
          const captures = withoutCapture(item.post.captures, captureId);
          if (captures === item.post.captures) {
            next.push(item);
            continue;
          }
          changed = true;
          if (captures.length === 0 && !hasPostContent(item.post.content)) {
            continue;
          }
          next.push({ ...item, post: { ...item.post, captures } });
          continue;
        }
        next.push(item);
      }
      return changed ? next : items;
    }),
  );
}
