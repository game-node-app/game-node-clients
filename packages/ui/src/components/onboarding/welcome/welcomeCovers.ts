import type { OnboardingCover } from "../types";

/**
 * The mural reads as a living wall from nine covers: three per column on wide,
 * four per row on compact. Below that the same covers are repeated so the wall
 * never falls back to empty placeholders.
 */
export const ONBOARDING_MURAL_MIN_COVERS = 9;

/**
 * Repeats the real covers until the mural has enough tiles. Copies get a
 * composite id so every tile keeps a unique key; images and names are the real
 * ones. An empty list stays empty: there is nothing honest to repeat.
 */
export function repeatCovers(
  covers: OnboardingCover[],
  minimum: number = ONBOARDING_MURAL_MIN_COVERS,
): OnboardingCover[] {
  if (covers.length === 0) return [];
  if (covers.length >= minimum) return covers;

  const total = Math.ceil(minimum / covers.length) * covers.length;

  return Array.from({ length: total }, (_, index) => {
    const cover = covers[index % covers.length];

    return { ...cover, id: `${cover.id}~${index}` };
  });
}
