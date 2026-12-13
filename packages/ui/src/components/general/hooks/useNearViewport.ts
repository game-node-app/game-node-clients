import { RefObject, useEffect, useRef, useState } from "react";

export interface UseNearViewportOptions {
  /**
   * Margin around the viewport that counts as "near", in the
   * `IntersectionObserver` format (`"400px"`, `"200px 0px"`). A generous
   * margin starts the work before the element is visible.
   */
  rootMargin?: string;
  /** Skips the observation entirely and reports `true` right away. */
  enabled?: boolean;
}

export interface UseNearViewportResult<T extends Element> {
  ref: RefObject<T | null>;
  isNearViewport: boolean;
}

/**
 * Latches `true` once the element approaches the viewport, so a section can
 * defer its requests (and its heavy children) until the reader is about to see
 * it. The latch never goes back to `false`, and the observer disconnects as
 * soon as it fires.
 *
 * Without an `IntersectionObserver` (SSR, jsdom, older WebViews) or when
 * `enabled` is `false` the hook reports `true` immediately, so nothing is ever
 * withheld when it cannot be observed.
 */
export function useNearViewport<T extends Element = HTMLElement>({
  rootMargin = "400px",
  enabled = true,
}: UseNearViewportOptions = {}): UseNearViewportResult<T> {
  const ref = useRef<T | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(
    () =>
      !enabled ||
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    if (isNearViewport) return;

    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a disabled observer means "always near"
      setIsNearViewport(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- jsdom has no IntersectionObserver; load eagerly
      setIsNearViewport(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (observed) => {
        if (!observed.some((entry) => entry.isIntersecting)) return;
        setIsNearViewport(true);
        observer.disconnect();
      },
      { rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, isNearViewport, rootMargin]);

  return { ref, isNearViewport };
}
