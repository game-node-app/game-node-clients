import { useEffect, useState } from "react";

const BOTTOM_GAP = 16;

/** The blocks of a side column, hidden whole when they do not fit. */
const RAIL_CARDS = '[data-slot$="-rail"] > *, [data-rail-extras] > *';

/**
 * Pins a column under a topbar and hides the cards that would be cut by the
 * bottom of the screen. `visibility` keeps the layout, so measuring is stable.
 */
function fitRail(rail: HTMLElement) {
  rail.style.setProperty(
    "top",
    "calc(var(--app-shell-header-offset, 0px) + 16px)",
  );

  const update = () => {
    const top = parseFloat(getComputedStyle(rail).top) || 0;
    const origin = rail.getBoundingClientRect().top;
    for (const card of rail.querySelectorAll<HTMLElement>(RAIL_CARDS)) {
      const bottom = top + card.getBoundingClientRect().bottom - origin;
      card.style.visibility = bottom > window.innerHeight ? "hidden" : "";
    }
  };

  update();
  window.addEventListener("resize", update);
  const observer =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(update);
  observer?.observe(rail);

  return () => {
    window.removeEventListener("resize", update);
    observer?.disconnect();
  };
}

/**
 * Sticky side column that may be taller than the screen: it moves with the page
 * until its last card shows, and back again as soon as the reader scrolls up.
 * Attach the returned ref to the sticky element, whose parent spans the feed.
 *
 * @param topOffset Where the column sticks while it fits, in pixels.
 * @param minTop How far up the column may move, in pixels. Keeps the first card
 * on screen, at the cost of what does not fit below it.
 * @param belowHeader For a topbar that covers the page (console header): the
 * column stays 16px below it and, instead of moving up under it, shows only the
 * cards that fit whole.
 */
export function useFollowingRail(
  topOffset: number,
  {
    minTop = -Infinity,
    belowHeader = false,
  }: { minTop?: number; belowHeader?: boolean } = {},
) {
  const [rail, setRail] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const track = rail?.parentElement;
    if (!rail || !track) return;

    if (belowHeader) return fitRail(rail);

    let top = topOffset;
    // The track scrolls with the page, whatever element does the scrolling.
    let previous = track.getBoundingClientRect().top;

    const update = () => {
      const current = track.getBoundingClientRect().top;
      const lowest = Math.max(
        minTop,
        Math.min(
          topOffset,
          window.innerHeight - rail.offsetHeight - BOTTOM_GAP,
        ),
      );
      top = Math.min(topOffset, Math.max(lowest, top + current - previous));
      previous = current;
      rail.style.setProperty("top", `${top}px`);
    };

    update();
    const options = { capture: true, passive: true };
    window.addEventListener("scroll", update, options);
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(update);
    observer?.observe(rail);

    return () => {
      window.removeEventListener("scroll", update, options);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [rail, topOffset, minTop, belowHeader]);

  return setRail;
}
