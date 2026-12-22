import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { feedKeys } from "./useFeed";

/**
 * When the last feed request started (epoch ms). Cards compare it with their
 * own counters: a like made after the request started is newer than what the
 * response brings. Read from the query cache because React can batch a short
 * fetch away.
 */
export function useFeedFetchStartedAt() {
  const queryClient = useQueryClient();
  const startedAtRef = useRef(0);

  useEffect(() => {
    if (queryClient.isFetching({ queryKey: feedKeys.all }) > 0) {
      startedAtRef.current = Date.now();
    }
    return queryClient.getQueryCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "fetch" &&
        event.query.queryKey[0] === feedKeys.all[0]
      ) {
        startedAtRef.current = Date.now();
      }
    });
  }, [queryClient]);

  return startedAtRef;
}
