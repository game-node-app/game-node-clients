import { type RefObject, useEffect, useState } from "react";

/** Nothing hides this close to the top of the page. */
const TOP_OFFSET = 200;
/** Scroll movement ignored as jitter. */
const THRESHOLD = 8;

/**
 * True after scrolling down, false again as soon as the reader scrolls up.
 * Follows the window on the web and the surrounding `ion-content` on mobile.
 */
export function useHideOnScrollDown(ref: RefObject<HTMLElement | null>) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last: number | undefined;
    const update = (position: number) => {
      const delta = position - (last ?? position);
      if (last !== undefined && Math.abs(delta) < THRESHOLD) return;
      last = position;
      if (position < TOP_OFFSET) setHidden(false);
      else if (delta !== 0) setHidden(delta > 0);
    };

    const handleScroll = () => update(window.scrollY);
    const handleIonScroll = (event: Event) => {
      // Ionic keeps other pages mounted, and they scroll on their own.
      const element = ref.current;
      if (!element || !(event.target as Node).contains(element)) return;
      update((event as CustomEvent<{ scrollTop: number }>).detail.scrollTop);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("ionScroll", handleIonScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("ionScroll", handleIonScroll);
    };
  }, [ref]);

  return hidden;
}
