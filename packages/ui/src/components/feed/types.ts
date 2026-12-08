import React from "react";

export interface InfiniteLoaderProps {
  fetchNextPage: () => Promise<void>;
  isFetching: boolean;
  hasNextPage: boolean;
  /**
   * How far outside the viewport the loader starts fetching (IntersectionObserver
   * `rootMargin`). Widening it on feed-like lists hides the request latency.
   */
  rootMargin?: string;
  /**
   * Replaces the default spinner while the next page loads, e.g. with the
   * dimmed "loading more" line used by the game discussion list.
   */
  message?: React.ReactNode;
}

export type InfiniteLoaderChildren = (
  props: InfiniteLoaderProps,
) => React.ReactNode;
