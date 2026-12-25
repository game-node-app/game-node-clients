import { useEffect, useLayoutEffect, useRef } from "react";

const DURATION_MS = 240;

/**
 * Animates an element's height (and, unless `fade` is off, fades it in) whenever
 * `view` changes, so swapping its content does not snap. Nothing runs on first mount.
 */
export function useViewTransition<T extends HTMLElement>(
  view: string,
  { fade = true }: { fade?: boolean } = {},
) {
  const ref = useRef<T>(null);
  const height = useRef(0);
  const previousView = useRef(view);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      height.current = element.offsetHeight;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const element = ref.current;
    if (previousView.current === view) return;
    previousView.current = view;
    if (!element?.animate) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    // Still the old view's height: the observer only reports after layout.
    const from = height.current;
    const animation = element.animate(
      [
        { height: `${from}px`, opacity: fade ? 0 : 1, overflow: "clip" },
        { height: `${element.offsetHeight}px`, opacity: 1, overflow: "clip" },
      ],
      { duration: DURATION_MS, easing: "ease-out" },
    );
    return () => animation.cancel();
  }, [view, fade]);

  return ref;
}
