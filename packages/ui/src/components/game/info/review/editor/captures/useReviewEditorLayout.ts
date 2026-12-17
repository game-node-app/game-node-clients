import { useEffect, useState } from "react";
import { PROJECT_CONTEXT } from "#@/util/projectContext";

const NARROW_QUERY = "(max-width: 47.99em)";

function initialNarrowViewport(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia(NARROW_QUERY).matches;
}

/**
 * The review editor uses the mobile chrome on the mobile app and on narrow
 * viewports (the modal is responsive), and the desktop chrome elsewhere.
 */
export function useReviewEditorLayout(): "web" | "mobile" {
  const [narrow, setNarrow] = useState<boolean>(initialNarrowViewport);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const media = window.matchMedia(NARROW_QUERY);
    const listener = (event: MediaQueryListEvent) => setNarrow(event.matches);
    media.addEventListener?.("change", listener);
    return () => media.removeEventListener?.("change", listener);
  }, []);

  return PROJECT_CONTEXT?.client === "mobile" || narrow ? "mobile" : "web";
}
