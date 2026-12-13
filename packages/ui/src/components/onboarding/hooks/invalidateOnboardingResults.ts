import type { QueryClient } from "@tanstack/react-query";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";

/**
 * Invalidate every read that changes when the flow writes the shelf: library
 * contents (which already covers profile metrics and achievement progress),
 * the level header, and the obtained achievements lists.
 */
export function invalidateOnboardingResults(
  queryClient: QueryClient,
): Promise<void> {
  return Promise.all([
    invalidateLibraryContentQueries(queryClient),
    queryClient.invalidateQueries({ queryKey: ["profile", "metrics"] }),
    queryClient.invalidateQueries({ queryKey: ["user-level"] }),
    queryClient.invalidateQueries({ queryKey: ["achievements"] }),
  ]).then(() => undefined);
}
