import { ReactNode, useCallback, useEffect, useState } from "react";

/**
 * Sections already shown since the last full page load. Only written from an
 * effect, so it stays empty on the server and during hydration.
 */
const shownSections = new Set<string>();

interface Props {
  children: ReactNode;
  /**
   * Identifies the section across page visits. Once shown, it mounts right away
   * when the visitor comes back: its chunk and data are cached, and the page has
   * its final height when Next restores the scroll position.
   */
  id?: string;
  /**
   * Placeholder rendered until the section mounts, so fast scrollers never hit
   * a blank gap. When it has the section's real height, `minHeight` is not
   * needed (and the wrapper can still collapse if the section ends up empty).
   */
  fallback?: ReactNode;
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
 * a placeholder `<div>` with `minHeight` (and optional `fallback`); nothing
 * inside `children` mounts, so the section's React Query hooks never fire and
 * its components stay out of the render. Once the placeholder approaches the
 * viewport (400px ahead by default), the children mount and stay mounted for
 * the rest of the page's life.
 *
 * Environments without `IntersectionObserver` mount the children right away.
 */
const DeferredSection = ({
  children,
  id,
  fallback = null,
  minHeight,
  className,
  rootMargin = "400px",
}: Props) => {
  const [mounted, setMounted] = useState(
    () => id !== undefined && shownSections.has(id),
  );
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

  useEffect(() => {
    if (mounted && id !== undefined) shownSections.add(id);
  }, [id, mounted]);

  // Keep the wrapper with `minHeight` even after `mounted` flips so a
  // `next/dynamic` or async-loading child does not collapse to 0px and cascade
  // lower DeferredSections into the viewport on first paint.
  return (
    <div
      ref={mounted ? undefined : ref}
      style={{ minHeight }}
      className={className}
    >
      {mounted ? children : fallback}
    </div>
  );
};

export { DeferredSection };
export default DeferredSection;
