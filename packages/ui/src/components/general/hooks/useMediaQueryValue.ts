import { useSyncExternalStore } from "react";

type MediaQueryStore = {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => boolean;
};

const stores = new Map<string, MediaQueryStore>();

const hasMatchMedia = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function";

/**
 * One `matchMedia` listener per query, shared by every consumer, so all of them
 * update in a single React commit. Grids call this hook several times per cover:
 * with a listener each, crossing the breakpoint ran one nested commit per
 * listener and hit React's "Maximum update depth exceeded".
 */
function getStore(query: string): MediaQueryStore {
  const existing = stores.get(query);
  if (existing) return existing;

  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  let mediaQuery: MediaQueryList | undefined;

  const store: MediaQueryStore = {
    subscribe(listener) {
      if (!hasMatchMedia()) return () => {};
      if (listeners.size === 0) {
        mediaQuery = window.matchMedia(query);
        mediaQuery.addEventListener?.("change", notify);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          mediaQuery?.removeEventListener?.("change", notify);
        }
      };
    },
    getSnapshot: () => Boolean(window.matchMedia(query)?.matches),
  };
  stores.set(query, store);
  return store;
}

/**
 * Like Mantine's `useMediaQuery`, but the first client render already has the
 * real value: content never renders in the wrong layout for a frame, which also
 * keeps the page height right when the router restores the scroll position.
 *
 * `fallback` is used on the server, while hydrating and without `matchMedia`.
 */
export function useMediaQueryValue(query: string, fallback: boolean): boolean {
  const store = getStore(query);
  return useSyncExternalStore(
    store.subscribe,
    () => (hasMatchMedia() ? store.getSnapshot() : fallback),
    () => fallback,
  );
}
