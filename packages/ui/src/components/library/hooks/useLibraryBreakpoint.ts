import { useMediaQuery } from "@mantine/hooks";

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

/**
 * The initial value is `false` for every query, so the server and the first
 * client render both treat the screen as desktop. The effect then matches the
 * real viewport, avoiding a hydration mismatch.
 */
export function useLibraryBreakpoint(): LibraryBreakpoint {
  const isMobile = useMediaQuery(LIBRARY_BREAKPOINT_QUERIES.mobile, false);
  const isTablet = useMediaQuery(LIBRARY_BREAKPOINT_QUERIES.tablet, false);
  const isLaptop = useMediaQuery(LIBRARY_BREAKPOINT_QUERIES.laptop, false);

  if (isMobile) return "mobile";
  if (isTablet) return "tablet";
  if (isLaptop) return "laptop";
  return "desktop";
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
