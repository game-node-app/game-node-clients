import { useEffect, useRef } from "react";
import { IconHeartFilled } from "@tabler/icons-react";

const DURATION_MS = 900;

// Pops in with a small overshoot, rests, then drifts up while fading out.
const KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "scale(0.3)", offset: 0, easing: "ease-out" },
  { opacity: 1, transform: "scale(1.15)", offset: 0.22, easing: "ease-in-out" },
  { opacity: 1, transform: "scale(0.95)", offset: 0.36, easing: "ease-in-out" },
  { opacity: 1, transform: "scale(1)", offset: 0.48 },
  { opacity: 1, transform: "scale(1)", offset: 0.65, easing: "ease-in" },
  { opacity: 0, transform: "translateY(-24px) scale(0.8)", offset: 1 },
];

/** Without motion the heart only fades in and out. */
const REDUCED_KEYFRAMES: Keyframe[] = [
  { opacity: 0 },
  { opacity: 1, offset: 0.25 },
  { opacity: 1, offset: 0.7 },
  { opacity: 0 },
];

function HeartBurst() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const animation = ref.current?.animate?.(
      reduceMotion ? REDUCED_KEYFRAMES : KEYFRAMES,
      { duration: DURATION_MS },
    );
    return () => animation?.cancel();
  }, []);

  return (
    // Invisible before and after the animation.
    <span ref={ref} className={"opacity-0 drop-shadow-lg"}>
      <IconHeartFilled size={80} />
    </span>
  );
}

/** Heart that bursts over a photo liked by double tap; change `playKey` to replay. */
export function DoubleTapHeart({ playKey }: { playKey: number }) {
  if (playKey === 0) return null;
  return (
    <span
      aria-hidden
      data-slot={"double-tap-heart"}
      className={
        "text-brand pointer-events-none absolute inset-0 z-20 grid place-items-center"
      }
    >
      <HeartBurst key={playKey} />
    </span>
  );
}
