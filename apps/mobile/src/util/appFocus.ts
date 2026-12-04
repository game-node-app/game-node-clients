import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { focusManager, type QueryClient } from "@tanstack/react-query";

/**
 * Drives React Query's focus state from the app lifecycle, so returning to the
 * app refetches the mounted queries older than `QUERY_STALE_TIME`.
 *
 * The WebView survives in the background and Ionic keeps visited pages
 * mounted, so reopening the app neither remounts nor refetches anything on
 * its own: `staleTime` only decides what is stale, a focus event is what makes
 * React Query look. On native, `appStateChange` is the reliable signal
 * (`visibilitychange` is not on iOS); in the browser, React Query's default
 * visibility listener stays.
 */
export function setupAppFocusManager(): void {
  if (!Capacitor.isNativePlatform()) return;

  focusManager.setEventListener((handleFocus) => {
    const handle = App.addListener("appStateChange", ({ isActive }) =>
      handleFocus(isActive),
    );
    return () => {
      void handle.then((h) => h.remove()).catch(console.error);
    };
  });
}

/**
 * Called once the persisted cache is restored at launch. Restored data is
 * shown right away, but it comes from an earlier session (up to the
 * persister's `maxAge`), so every query is flagged for a background refetch
 * when it mounts, including ones with `staleTime: Infinity`, whose value is
 * only meant to hold within a session. Nothing is fetched here.
 */
export function markRestoredQueriesStale(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ refetchType: "none" });
}
