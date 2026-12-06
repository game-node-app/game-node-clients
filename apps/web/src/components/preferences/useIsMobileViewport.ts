import { useEffect, useState } from "react";

/**
 * `undefined` until the client has measured the viewport, then whether it is below Tailwind's `md`
 * (768px). Used where the desktop branch must not flash before the mobile one.
 */
export function useIsMobileViewport(): boolean | undefined {
  const [isMobile, setIsMobile] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    setIsMobile(query.matches);
  }, []);

  return isMobile;
}
