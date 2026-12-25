import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  window.addEventListener("resize", onChange);
  window.addEventListener("orientationchange", onChange);
  return () => {
    window.removeEventListener("resize", onChange);
    window.removeEventListener("orientationchange", onChange);
  };
};

/**
 * Window height, already correct on the first client render. Mantine's
 * `useViewportSize` reports 0 until its effect runs, which moves any layout
 * sized from it. It is 0 only on the server and while hydrating.
 */
export function useViewportHeight() {
  return useSyncExternalStore(
    subscribe,
    () => window.innerHeight,
    () => 0,
  );
}
