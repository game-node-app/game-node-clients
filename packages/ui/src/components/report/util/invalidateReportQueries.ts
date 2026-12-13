import type { QueryClient } from "@tanstack/react-query";

/**
 * Query key prefixes whose results change when a report is handled: deciding
 * one report closes every report filed against the same target, so the detail
 * of any report id in that group changes too.
 */
const REPORT_QUERY_PREFIXES: readonly (readonly unknown[])[] = [
  // Queue entries (["reports", "all", ...]).
  ["reports"],
  // Detail of a single representative report (["report", id]).
  ["report"],
];

/**
 * Invalidates every cached report read. Call it after handling a report
 * instead of listing keys at each call site.
 */
export function invalidateReportQueries(
  queryClient: QueryClient,
): Promise<void> {
  return Promise.all(
    REPORT_QUERY_PREFIXES.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey: [...queryKey] }),
    ),
  ).then(() => undefined);
}
