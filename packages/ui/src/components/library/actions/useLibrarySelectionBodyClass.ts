import { useEffect } from "react";

/** Body class wave 3 (C1) uses to hide the Ionic tab bar during selection. */
export const LIBRARY_SELECTING_BODY_CLASS = "gn-library-selecting";

let activeSelectionSurfaces = 0;

/**
 * Adds `gn-library-selecting` to `document.body` while a mobile selection is
 * active and removes it on exit/unmount. A module counter keeps the class when
 * both the selection header and the bottom bar are mounted (and removes it
 * only after the last one leaves).
 */
export function useLibrarySelectionBodyClass(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    activeSelectionSurfaces += 1;
    document.body.classList.add(LIBRARY_SELECTING_BODY_CLASS);

    return () => {
      activeSelectionSurfaces = Math.max(0, activeSelectionSurfaces - 1);
      if (activeSelectionSurfaces === 0) {
        document.body.classList.remove(LIBRARY_SELECTING_BODY_CLASS);
      }
    };
  }, [enabled]);
}
