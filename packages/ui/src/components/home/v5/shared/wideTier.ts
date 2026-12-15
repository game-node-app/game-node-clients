import { useMediaQueryValue } from "#@/components/general/hooks/useMediaQueryValue";

/**
 * Width steps of the web Home. `large` (92em) starts where ten capped hero
 * covers fit, inside the shell's 1408px container; `2xl`/wide (120em) grows
 * the content to 1760px and `3xl`/ultrawide (160em) to 2080px.
 */
export type V5WideTier = "base" | "large" | "wide" | "ultrawide";

export const V5_LARGE_QUERY = "(min-width: 92em)";
export const V5_WIDE_QUERY = "(min-width: 120em)";
export const V5_ULTRAWIDE_QUERY = "(min-width: 160em)";

/** Maps the media-query matches to a tier; the widest match wins. */
export function resolveV5WideTier(
  large: boolean,
  wide: boolean,
  ultrawide: boolean,
): V5WideTier {
  if (ultrawide) return "ultrawide";
  if (wide) return "wide";
  if (large) return "large";
  return "base";
}

/** Active width tier of the web Home; SSR and hydration fall back to `base`. */
export function useV5WideTier(): V5WideTier {
  const large = useMediaQueryValue(V5_LARGE_QUERY, false);
  const wide = useMediaQueryValue(V5_WIDE_QUERY, false);
  const ultrawide = useMediaQueryValue(V5_ULTRAWIDE_QUERY, false);
  return resolveV5WideTier(large, wide, ultrawide);
}

/** How many items each Home section shows at a width tier. */
export interface V5WideLimits {
  heroCovers: number;
  visitorCovers: number;
  firstVisitCovers: number;
  trendingCovers: number;
  captures: number;
  reviews: number;
  blogPosts: number;
  activityRows: number;
  activityFetch: number;
}

/** Limits per tier: the larger layout shows more items, never just bigger ones. */
export const V5_WIDE_LIMITS: Record<V5WideTier, V5WideLimits> = {
  base: {
    heroCovers: 9,
    visitorCovers: 6,
    firstVisitCovers: 7,
    trendingCovers: 3,
    captures: 3,
    reviews: 4,
    blogPosts: 2,
    activityRows: 12,
    activityFetch: 20,
  },
  large: {
    heroCovers: 10,
    visitorCovers: 8,
    firstVisitCovers: 10,
    trendingCovers: 4,
    captures: 3,
    reviews: 4,
    blogPosts: 2,
    activityRows: 16,
    activityFetch: 30,
  },
  wide: {
    heroCovers: 12,
    visitorCovers: 10,
    firstVisitCovers: 12,
    trendingCovers: 5,
    captures: 5,
    reviews: 6,
    blogPosts: 3,
    activityRows: 24,
    activityFetch: 50,
  },
  ultrawide: {
    heroCovers: 14,
    visitorCovers: 10,
    firstVisitCovers: 14,
    trendingCovers: 7,
    captures: 7,
    reviews: 8,
    blogPosts: 4,
    activityRows: 24,
    activityFetch: 50,
  },
};
