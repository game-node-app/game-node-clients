import { useEffect } from "react";
import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  ReviewFeedItemDto,
  ReviewFeedPaginatedResponseDto,
  ReviewsService,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { authClient } from "#@/components/auth/authClient";
import { getContentTranslationPreferencesKey } from "#@/components/translation/hooks/useContentTranslationPreferences";

export const REVIEW_FEED_PAGE_SIZE = 30;
export const TRENDING_FEED_LIMIT = 50;
export const REVIEW_FEED_LIST_QUERY_KEY = ["reviews", "feed", "list"] as const;

export type ReviewFeedCriteria = "all" | "following" | "trending";

export interface UseReviewFeedOptions {
  criteria: ReviewFeedCriteria;
  rating?: number;
  withContent?: boolean;
  targetLocale: "en" | "pt-BR";
  enabled?: boolean;
}

export const getReviewFeedQueryKey = ({
  criteria,
  rating,
  withContent,
  targetLocale,
  viewerId,
}: UseReviewFeedOptions & { viewerId?: string }) => [
  ...REVIEW_FEED_LIST_QUERY_KEY,
  criteria,
  rating ?? null,
  withContent === true ? true : null,
  targetLocale,
  viewerId ?? null,
];

export function useReviewFeed({
  criteria,
  rating,
  withContent,
  targetLocale,
  enabled = true,
}: UseReviewFeedOptions) {
  const viewerId = useUserId();
  const { isPending: sessionPending } = authClient.useSession();
  const queryClient = useQueryClient();
  const queryKey = getReviewFeedQueryKey({
    criteria,
    rating,
    withContent,
    targetLocale,
    viewerId,
  });
  const requestEnabled = enabled && !sessionPending;
  const query = useInfiniteQuery<
    ReviewFeedPaginatedResponseDto,
    Error,
    InfiniteData<ReviewFeedPaginatedResponseDto>,
    readonly unknown[],
    string | null
  >({
    queryKey,
    queryFn: async ({ pageParam }) => {
      const response = await ReviewsService.reviewsControllerFindFeedV1(
        criteria,
        rating,
        withContent === true ? true : undefined,
        targetLocale,
        pageParam ?? undefined,
        undefined,
        criteria === "trending" ? TRENDING_FEED_LIMIT : REVIEW_FEED_PAGE_SIZE,
      );
      seedFeedSideCaches(queryClient, response, viewerId);
      return response;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      criteria !== "trending" && lastPage.hasNextPage && lastPage.nextCursor
        ? lastPage.nextCursor
        : undefined,
    enabled: requestEnabled,
    placeholderData: (previous) => previous,
  });

  const pages = query.data?.pages;
  useEffect(() => {
    if (!pages) return;
    const actorKey = viewerId ?? "anonymous";
    const preferences = pages[0]?.viewer?.translationPreferences;
    if (viewerId && preferences) {
      const preferencesKey = getContentTranslationPreferencesKey(viewerId);
      if (queryClient.getQueryData(preferencesKey) === undefined) {
        queryClient.setQueryData(preferencesKey, preferences);
      }
    }
    for (const page of pages) {
      for (const item of page.data) {
        const statisticsKey = [
          "statistics",
          StatisticsSourceRequestDto.sourceType.REVIEW,
          item.id,
          actorKey,
        ];
        if (queryClient.getQueryData(statisticsKey) === undefined) {
          queryClient.setQueryData(statisticsKey, {
            ...item.statistics,
            sourceType: StatisticsSourceRequestDto.sourceType.REVIEW,
            sourceId: item.id,
          });
        }
      }
    }
  }, [pages, queryClient, viewerId]);

  const items: ReviewFeedItemDto[] = pages?.flatMap((page) => page.data) ?? [];
  const summary = pages?.[0]?.summary ?? null;
  const viewer = pages?.[0]?.viewer ?? null;
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKey.slice(0, 2) });

  return {
    ...query,
    isLoading: query.isLoading || (enabled && sessionPending),
    items,
    summary,
    viewer,
    queryKey,
    invalidate,
  };
}

function seedFeedSideCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  response: ReviewFeedPaginatedResponseDto,
  viewerId: string | undefined,
) {
  const actorKey = viewerId ?? "anonymous";
  const preferences = response.viewer?.translationPreferences;
  if (viewerId && preferences) {
    const preferencesKey = getContentTranslationPreferencesKey(viewerId);
    if (queryClient.getQueryData(preferencesKey) === undefined) {
      queryClient.setQueryData(preferencesKey, preferences);
    }
  }
  for (const item of response.data) {
    const statisticsKey = [
      "statistics",
      StatisticsSourceRequestDto.sourceType.REVIEW,
      item.id,
      actorKey,
    ];
    if (queryClient.getQueryData(statisticsKey) === undefined) {
      queryClient.setQueryData(statisticsKey, {
        ...item.statistics,
        sourceType: StatisticsSourceRequestDto.sourceType.REVIEW,
        sourceId: item.id,
      });
    }
  }
}
