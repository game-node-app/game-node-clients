import { useInfiniteQuery } from "@tanstack/react-query";
import { DailyService } from "@repo/wrapper/server";
import type { DailyMode } from "#@/components/daily/util/dailyModes";
import { useUserId } from "#@/components/auth/hooks/useUserId";

/** A month of puzzles per request. */
const PAGE_SIZE = 31;

/** Past puzzles, newest first; each page reaches further back. */
export function useDailyArchive(mode: DailyMode) {
  const userId = useUserId();
  return useInfiniteQuery({
    queryKey: ["daily", "archive", mode, userId],
    queryFn: ({ pageParam }) =>
      DailyService.dailyControllerFindArchiveV1(mode, pageParam, PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.pagination.hasNextPage
        ? pages.reduce((total, page) => total + page.data.length, 0)
        : undefined,
  });
}
