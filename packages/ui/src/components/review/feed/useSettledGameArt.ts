import { useEffect, useState } from "react";

interface SettledArtState {
  gameId: number | undefined;
  base: string | undefined;
  current: string | undefined;
  hasChanged: boolean;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Focus backdrop art: waits 250 ms after the reader settles on a game before
 * swapping, and keeps the previous art when the newly focused game has no art.
 * The returned `base`/`current` pair lets the backdrop crossfade over 400 ms
 * (CSS disables the animation under reduced motion).
 */
export function useSettledGameArt(
  gameId: number | undefined,
  art: string | undefined,
) {
  const [settled, setSettled] = useState<SettledArtState>(() => ({
    gameId,
    base: undefined,
    current: art,
    hasChanged: false,
  }));

  useEffect(() => {
    if (gameId == null || !art) return;
    const delay = prefersReducedMotion() ? 0 : 250;
    const timer = window.setTimeout(() => {
      setSettled((previous) => {
        if (previous.gameId === gameId && previous.current === art) {
          return previous;
        }
        return {
          gameId,
          base: previous.current,
          current: art,
          hasChanged: previous.current != null && previous.current !== art,
        };
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [art, gameId]);

  return settled;
}
