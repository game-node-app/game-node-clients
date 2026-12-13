import { queryOptions, useQuery } from "@tanstack/react-query";
import { AwardsService } from "@repo/wrapper/server";

export function awardEventCategoriesOptions(eventId: number) {
  return queryOptions({
    queryKey: ["awards", "event", eventId, "categories"],
    queryFn: () =>
      AwardsService.awardsControllerGetCategoriesByEventIdV1(eventId),
  });
}

/** `eventId` is optional so callers can keep the read disabled by phase. */
export function useAwardEventCategories(eventId: number | undefined) {
  return useQuery({
    queryKey: ["awards", "event", eventId, "categories"],
    queryFn: () => {
      return AwardsService.awardsControllerGetCategoriesByEventIdV1(eventId!);
    },
    enabled: !!eventId,
  });
}
