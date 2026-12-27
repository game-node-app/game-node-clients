import { GameRepositoryService } from "@repo/wrapper/server";
import { type QueryMeta, useQuery } from "@tanstack/react-query";

/** Release count and first games of each day from `from` to `to` (inclusive, YYYY-MM-DD). */
export function useReleaseCalendar(
  from: string,
  to: string,
  options: { meta?: QueryMeta } = {},
) {
  return useQuery({
    meta: options.meta,
    queryKey: ["game", "releaseCalendar", from, to],
    queryFn: () =>
      GameRepositoryService.gameRepositoryControllerGetReleaseCalendarV1(
        from,
        to,
      ),
  });
}
