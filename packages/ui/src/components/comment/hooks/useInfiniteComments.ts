import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  CommentService,
  type FindCommentsCursorResponseDto,
} from "@repo/wrapper/server";
import type { UserComment } from "../types";

export type CommentsCursorSourceType = "review" | "activity" | "post";

export interface UseInfiniteCommentsOptions {
  sourceId: string;
  sourceType: CommentsCursorSourceType;
  limit?: number;
  enabled?: boolean;
}

export function useInfiniteComments({
  sourceId,
  sourceType,
  limit = 20,
  enabled = true,
}: UseInfiniteCommentsOptions) {
  const queryClient = useQueryClient();
  const queryKey = ["comments", "cursor", sourceType, sourceId, limit] as const;
  const query = useInfiniteQuery<
    FindCommentsCursorResponseDto,
    Error,
    InfiniteData<FindCommentsCursorResponseDto>,
    readonly unknown[],
    string | null
  >({
    queryKey,
    queryFn: async ({ pageParam }) =>
      CommentService.commentControllerFindAllCursorV1(
        sourceId,
        sourceType,
        pageParam ?? undefined,
        limit,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage && lastPage.nextCursor
        ? lastPage.nextCursor
        : undefined,
    enabled,
  });

  const pages = query.data?.pages;
  const comments: UserComment[] =
    pages?.flatMap((page) => page.data as UserComment[]) ?? [];
  const totalItems = pages?.[0]?.totalItems ?? 0;
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKey.slice(0, 4) });

  return {
    ...query,
    comments,
    totalItems,
    queryKey,
    invalidate,
  };
}
