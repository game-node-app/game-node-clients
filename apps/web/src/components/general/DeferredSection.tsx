import { ReactNode, useCallback, useEffect, useState } from "react";

interface Props {
  children: ReactNode;
  /**
   * Height (px) the placeholder keeps while the section waits, so the page
   * below does not jump when it mounts. Match the section's real height.
   */
  minHeight?: number;
  className?: string;
  /** How far ahead of the viewport the section mounts. */
  rootMargin?: string;
}

/**
 * Client-side "render when near the viewport" wrapper for below-the-fold
 * sections.
 *
 * Server-side (and on the first client render, so hydration matches) it renders
 * a placeholder `<div>` with `minHeight`; nothing inside mounts, so the
 * section's React Query hooks never fire and its components stay out of the
 * render. Once the placeholder approaches the viewport (400px ahead by
 * default), the children mount and stay mounted for the rest of the page's
 * life.
 *
 * Environments without `IntersectionObserver` mount the children right away.
 */
const DeferredSection = ({
  children,
  minHeight,
  className,
  rootMargin = "400px",
}: Props) => {
  const [mounted, setMounted] = useState(false);
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);

  // Older WebViews and jsdom may not provide `IntersectionObserver`. Handled on
  // ref attach (not in the effect below) so the server render stays on the
  // placeholder and hydration matches it.
  const ref = useCallback((element: HTMLDivElement | null) => {
    if (element != null && typeof IntersectionObserver === "undefined") {
      setMounted(true);
    }
    setAnchor(element);
  }, []);

  useEffect(() => {
    if (mounted || !anchor || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [anchor, mounted, rootMargin]);

  // Keep the wrapper with `minHeight` even after `mounted` flips so a
  // `next/dynamic` or async-loading child does not collapse to 0px and cascade
  // lower DeferredSections into the viewport on first paint.
  return (
    <div
      ref={mounted ? undefined : ref}
      style={{ minHeight }}
      className={className}
    >
      {mounted ? children : null}
    </div>
  );
};

export { DeferredSection };
export default DeferredSection;
