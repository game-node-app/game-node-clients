import { useInfiniteQuery } from "@tanstack/react-query";
import { ActivitiesFeedService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";

export type ActivityCriteria = "following" | "all";

/** Some browsers report a missing zone or "Etc/Unknown", which the server rejects. */
function getTimeZone() {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return timeZone && timeZone !== "Etc/Unknown" ? timeZone : undefined;
}

/**
 * The activity feed, already grouped by the server: a page never splits a
 * group, and the cursor keeps the pages stable when new activities arrive.
 */
export function useActivityGroups(criteria: ActivityCriteria) {
  const viewerId = useUserId();
  // Groups break at the viewer's midnight.
  const timeZone = getTimeZone();

  return useInfiniteQuery({
    queryKey: [
      "activities",
      "groups",
      criteria,
      viewerId ?? null,
      timeZone ?? null,
    ],
    queryFn: ({ pageParam }) =>
      ActivitiesFeedService.activitiesFeedControllerFindGroupsV1(
        criteria,
        undefined,
        pageParam ?? undefined,
        timeZone,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}
