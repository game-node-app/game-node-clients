import { ExtendedUseInfiniteQueryResult } from "#@/util/types/ExtendedUseQueryResult";
import {
  NotificationInboxItemDto,
  NotificationReadItemDto,
  NotificationsResponseDto,
  NotificationsService,
} from "@repo/wrapper/server";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useUserId } from "#@/components/auth/hooks/useUserId";

export const DEFAULT_NOTIFICATIONS_LIMIT = 10;
export const MAX_READ_ACK_BATCH_SIZE = 100;

/** Server-side read-state filter of the notification inbox. */
export type NotificationInboxFilter = "all" | "unread";

/** Prefix shared by every aggregated inbox query, regardless of the filter. */
export const NOTIFICATIONS_AGGREGATED_QUERY_KEY = [
  "notifications",
  "aggregated",
] as const;

/**
 * Cache key of one inbox filter. Each filter keeps its own cursor, so they can
 * never share a query (the server rejects a cursor used with another filter).
 */
export function getNotificationsInboxKey(
  userId: string | undefined,
  filter: NotificationInboxFilter = "all",
): (string | undefined)[] {
  return [
    NOTIFICATIONS_AGGREGATED_QUERY_KEY[0],
    NOTIFICATIONS_AGGREGATED_QUERY_KEY[1],
    "infinite",
    userId,
    filter,
  ];
}

export async function acknowledgeNotificationsRead(
  items: NotificationInboxItemDto[],
): Promise<boolean> {
  if (!items || items.length === 0) return false;

  const map = new Map<number, number>();
  for (const item of items) {
    if (item.readVersion >= item.version) continue;
    const existing = map.get(item.id);
    if (existing == null || item.version > existing) {
      map.set(item.id, item.version);
    }
  }

  if (map.size === 0) return false;

  const deduplicated: NotificationReadItemDto[] = Array.from(map.entries()).map(
    ([id, version]) => ({ id, version }),
  );

  for (let i = 0; i < deduplicated.length; i += MAX_READ_ACK_BATCH_SIZE) {
    const chunk = deduplicated.slice(i, i + MAX_READ_ACK_BATCH_SIZE);
    await NotificationsService.notificationsControllerAcknowledgeReadV1({
      items: chunk,
    });
  }

  return true;
}

export function useInfiniteAggregatedNotifications(
  limit = DEFAULT_NOTIFICATIONS_LIMIT,
  filter: NotificationInboxFilter = "all",
): ExtendedUseInfiniteQueryResult<NotificationsResponseDto> {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getNotificationsInboxKey(userId, filter);
  const invalidate = () => {
    queryClient.invalidateQueries({
      queryKey,
    });
  };

  return {
    ...useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam }) => {
        return NotificationsService.notificationsControllerFindAllV1(
          pageParam,
          limit,
          filter,
        );
      },
      placeholderData: keepPreviousData,
      getNextPageParam: (lastPage) => {
        return lastPage.pagination.hasMore && lastPage.pagination.nextCursor
          ? lastPage.pagination.nextCursor
          : undefined;
      },
      initialPageParam: undefined as string | undefined,
      enabled: !!userId,
      // The inbox refreshes at most once a minute, and never while the tab is
      // in the background: a hidden tab does not need a poll of its own.
      staleTime: 60000,
      refetchInterval: 60000,
      refetchIntervalInBackground: false,
    }),
    queryKey,
    invalidate,
  };
}
