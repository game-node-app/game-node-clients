import { useEffect, useRef, useState, type MouseEvent } from "react";

/** A second tap within this window is a double tap. */
export const DOUBLE_TAP_MS = 350;

/**
 * Tells a single tap on a feed photo from a double tap: one tap opens it after a
 * short wait, two or more like it without opening. When disabled, and for keyboard
 * activation, it opens right away.
 */
export function useDoubleTapLike(enabled: boolean) {
  // The last tap: waiting to open, or already part of a like.
  const pending = useRef<{ key: string; timer: number } | null>(null);
  /** Changes on every double tap, to replay the heart. */
  const [heartKey, setHeartKey] = useState(0);

  const cancel = () => {
    window.clearTimeout(pending.current?.timer);
    pending.current = null;
  };

  // oxlint-disable-next-line react/exhaustive-deps -- only on unmount
  useEffect(() => cancel, []);

  /** `like` must only add a like, never remove one. */
  const handleTap = (
    event: MouseEvent,
    key: string,
    open: () => void,
    like: () => void,
  ) => {
    // `detail` is 0 for clicks that come from the keyboard.
    if (!enabled || event.detail === 0) {
      open();
      return;
    }
    const isRepeatedTap = pending.current?.key === key;
    cancel();
    if (isRepeatedTap) {
      setHeartKey((current) => current + 1);
      like();
    }
    const timer = window.setTimeout(() => {
      pending.current = null;
      // Taps that keep coming after a like must not open the photo.
      if (!isRepeatedTap) open();
    }, DOUBLE_TAP_MS);
    pending.current = { key, timer };
  };

  return { handleTap, heartKey };
}
