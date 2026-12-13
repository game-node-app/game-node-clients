import { useEffect, useState } from "react";
import { getXpCountValue } from "./doneModel";

const COUNT_UP_DURATION_MS = 900;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * One-time XP count-up of the celebration. `enabled` is false after the first
 * view (a refresh answers `justUnlocked: false`) and under reduced motion, so
 * the value is then simply the final reward.
 */
export function useXpCountUp(target: number | null, enabled: boolean): number {
  const [value, setValue] = useState(target ?? 0);

  useEffect(() => {
    if (target == null) {
      setValue(0);
      return;
    }

    if (!enabled || prefersReducedMotion()) {
      setValue(target);
      return;
    }

    const startedAt = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const elapsed = now - startedAt;
      setValue(getXpCountValue(target, elapsed, COUNT_UP_DURATION_MS));

      if (elapsed < COUNT_UP_DURATION_MS) {
        frame = requestAnimationFrame(tick);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [target, enabled]);

  return value;
}
