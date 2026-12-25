import { useLocalStorage } from "@mantine/hooks";
import { useState } from "react";

/** Slow start and end, so the columns glide instead of snapping. */
export const SIDE_CARDS_TRANSITION = {
  duration: 500,
  easing: "cubic-bezier(0.4, 0, 0.2, 1)",
};

/**
 * Whether the optional side cards of a feed are hidden. Remembered per device
 * and read after mount, so it matches the server render. Only a click
 * animates: restoring a saved choice on load must not move anything.
 */
export function useSideCards(storageKey: string) {
  const [hidden, setHidden] = useLocalStorage({
    key: storageKey,
    defaultValue: false,
  });
  const [animate, setAnimate] = useState(false);

  const toggle = () => {
    setAnimate(true);
    setHidden((previous) => !previous);
  };

  return { hidden, animate, toggle };
}
