import { useEffect, useState } from "react";
import { useReducedMotion } from "@mantine/hooks";

const ROTATION_INTERVAL_MS = 5_000;

/**
 * Counts the swaps of the captures mosaic. It holds still while `paused`, in a
 * background tab, and for people who reduce motion.
 */
export function useHomeV5CaptureRotation(paused: boolean) {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (paused || reducedMotion) return;

    const timer = setInterval(() => {
      if (!document.hidden) setStep((current) => current + 1);
    }, ROTATION_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion]);

  return step;
}
