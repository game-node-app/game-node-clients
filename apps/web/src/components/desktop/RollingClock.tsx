import { useReducedMotion } from "@mantine/hooks";
import { useEffect, useRef, useState } from "react";

const DURATION_MS = 900;

const format = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

type Props = {
  /** Minutes since midnight. */
  minutes: number;
  className?: string;
};

/**
 * Clock that runs to each new time. It writes to the node directly, so the
 * frames of the animation do not render React. Decorative: every chapter has
 * its own `<time>`.
 */
export const RollingClock = ({ minutes, className }: Props) => {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(minutes);
  // React always renders the first time; the effect owns the text after that.
  const [initial] = useState(minutes);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    const from = shown.current;
    if (!node || from === minutes) return;

    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = reduceMotion
        ? 1
        : Math.min((now - start) / DURATION_MS, 1);
      const eased = 1 - (1 - progress) ** 4;
      shown.current = Math.round(from + (minutes - from) * eased);
      node.textContent = format(shown.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [minutes, reduceMotion]);

  return (
    <span ref={ref} className={className} aria-hidden suppressHydrationWarning>
      {format(initial)}
    </span>
  );
};
