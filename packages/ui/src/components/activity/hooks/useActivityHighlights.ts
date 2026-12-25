import { useQuery } from "@tanstack/react-query";
import { ActivitiesFeedService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ActivityCriteria } from "./useActivityGroups";

/** Games and people of the recent activity, the same on every feed page. */
export function useActivityHighlights(criteria: ActivityCriteria) {
  const viewerId = useUserId();

  return useQuery({
    queryKey: ["activities", "highlights", criteria, viewerId ?? null],
    queryFn: () =>
      ActivitiesFeedService.activitiesFeedControllerFindHighlightsV1(criteria),
  });
}
