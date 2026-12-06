import {
  IonProgressBar,
  useIonViewDidLeave,
  useIonViewWillEnter,
} from "@ionic/react";
import { useState, useSyncExternalStore } from "react";
import {
  notifyManager,
  type Query,
  type QueryCache,
  useIsMutating,
  useQueryClient,
} from "@tanstack/react-query";
import { useDelayedLoadingIndicator } from "@/components/general/hooks/useDelayedLoadingIndicator";

interface Props {
  /**
   * @see useDelayedLoadingIndicator
   */
  showDelayMs?: number;
  /**
   * @see useDelayedLoadingIndicator
   */
  minVisibleMs?: number;
}

/**
 * Renders a Progress bar whenever a query is loading data that isn't on screen
 * yet or a mutation is in progress.
 *
 * Background refetches (polling, `refetchOnMount` with cached data) are ignored,
 * so the bar doesn't blink every few seconds. Fast requests never show it at
 * all. It is absolutely positioned at the bottom of the header on purpose: it
 * must not take part in the layout, otherwise showing it would push the page
 * content down.
 * @constructor
 * @see @tanstack/react-query
 *
 * Ionic keeps every visited page mounted. Only the visible one subscribes to
 * the query cache, so hidden pages don't react to every cache event.
 */
const QueryProgressBar = (props: Props) => {
  const [isViewVisible, setIsViewVisible] = useState(false);
  useIonViewWillEnter(() => setIsViewVisible(true));
  useIonViewDidLeave(() => setIsViewVisible(false));

  return (
    <div className={"pointer-events-none absolute inset-x-0 bottom-0 z-10"}>
      {isViewVisible && <QueryProgressIndicator {...props} />}
    </div>
  );
};

/**
 * Only the very first attempt of a query is loading something the user cannot
 * see. Background refetches, retries and reloads of queries that already failed
 * are silent: `errorUpdateCount` marks a query that failed before, even though a
 * new fetch resets `status` back to "pending".
 */
const isFirstLoad = (query: Query) =>
  query.state.fetchStatus === "fetching" &&
  query.state.status === "pending" &&
  query.state.fetchFailureCount === 0 &&
  query.state.errorUpdateCount === 0;

interface FirstLoadStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => boolean;
}

const firstLoadStores = new WeakMap<QueryCache, FirstLoadStore>();

/**
 * Whether any query is on its first load, kept up to date from the cache
 * events: each event re-checks only the query it is about. `useIsFetching`
 * with a predicate walked the whole cache (hundreds of queries on mobile,
 * where nothing is garbage collected) on every event, dozens of times while a
 * page loaded.
 */
function getFirstLoadStore(cache: QueryCache): FirstLoadStore {
  const existing = firstLoadStores.get(cache);
  if (existing) return existing;

  const loading = new Set<string>();
  const listeners = new Set<() => void>();
  let unsubscribe: (() => void) | undefined;
  const notify = notifyManager.batchCalls(() =>
    listeners.forEach((listener) => listener()),
  );
  const track = (query: Query) => {
    const wasLoading = loading.has(query.queryHash);
    if (wasLoading === isFirstLoad(query)) return false;
    if (wasLoading) loading.delete(query.queryHash);
    else loading.add(query.queryHash);
    return true;
  };

  const store: FirstLoadStore = {
    subscribe(listener) {
      if (listeners.size === 0) {
        loading.clear();
        cache.getAll().forEach(track);
        unsubscribe = cache.subscribe((event) => {
          const changed =
            event.type === "removed"
              ? loading.delete(event.query.queryHash)
              : track(event.query);
          if (changed) notify();
        });
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) unsubscribe?.();
      };
    },
    getSnapshot: () =>
      listeners.size > 0 ? loading.size > 0 : cache.getAll().some(isFirstLoad),
  };
  firstLoadStores.set(cache, store);
  return store;
}

const QueryProgressIndicator = ({ showDelayMs, minVisibleMs }: Props) => {
  const store = getFirstLoadStore(useQueryClient().getQueryCache());
  const isLoading = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const isMutating = useIsMutating();
  const isVisible = useDelayedLoadingIndicator(isLoading || isMutating > 0, {
    showDelayMs,
    minVisibleMs,
  });

  return isVisible ? <IonProgressBar type={"indeterminate"} /> : null;
};

export { QueryProgressBar };
