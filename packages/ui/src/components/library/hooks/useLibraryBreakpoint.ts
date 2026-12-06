import { useSyncExternalStore } from "react";

/**
 * Responsive tiers of the library screen (design.md §4):
 * mobile < 768, tablet 768–1023, laptop 1024–1279, desktop ≥ 1280.
 */
export type LibraryBreakpoint = "mobile" | "tablet" | "laptop" | "desktop";

export const LIBRARY_BREAKPOINT_QUERIES = {
  mobile: "(max-width: 47.99em)",
  tablet: "(min-width: 48em) and (max-width: 63.99em)",
  laptop: "(min-width: 64em) and (max-width: 79.99em)",
  desktop: "(min-width: 80em)",
} as const;

const matches = (query: string) => window.matchMedia(query).matches;

function getBreakpoint(): LibraryBreakpoint {
  if (matches(LIBRARY_BREAKPOINT_QUERIES.mobile)) return "mobile";
  if (matches(LIBRARY_BREAKPOINT_QUERIES.tablet)) return "tablet";
  if (matches(LIBRARY_BREAKPOINT_QUERIES.laptop)) return "laptop";
  return "desktop";
}

function subscribe(onChange: () => void) {
  const lists = Object.values(LIBRARY_BREAKPOINT_QUERIES).map((query) =>
    window.matchMedia(query),
  );
  for (const list of lists) list.addEventListener?.("change", onChange);
  return () => {
    for (const list of lists) list.removeEventListener?.("change", onChange);
  };
}

const getServerBreakpoint = (): LibraryBreakpoint => "desktop";

/**
 * The server render and hydration treat the screen as desktop, which avoids a
 * hydration mismatch. Any other render (the mobile app, client navigation on
 * web) reads the viewport right away: starting from desktop there mounted the
 * whole desktop layout on phones and replaced it a frame later.
 */
export function useLibraryBreakpoint(): LibraryBreakpoint {
  return useSyncExternalStore(subscribe, getBreakpoint, getServerBreakpoint);
}

export function isMobileLibraryBreakpoint(
  breakpoint: LibraryBreakpoint,
): boolean {
  return breakpoint === "mobile";
}

/** The sidebar is rendered from the laptop tier up (design.md §4). */
export function hasLibrarySidebar(breakpoint: LibraryBreakpoint): boolean {
  return breakpoint === "laptop" || breakpoint === "desktop";
}
