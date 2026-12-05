import { useEffect, useRef, useState } from "react";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { hasLibrarySidebar } from "#@/components/library/hooks/useLibraryBreakpoint";
import { countActiveLibraryFilters } from "#@/components/library/state/libraryQuery";
import { LibrarySidebar } from "#@/components/library/desktop/LibrarySidebar";
import { LibraryHeader } from "#@/components/library/desktop/LibraryHeader";
import { LibraryToolbar } from "#@/components/library/desktop/LibraryToolbar";
import { LibraryActiveFilters } from "#@/components/library/desktop/LibraryActiveFilters";
import { LibraryViewsSelector } from "#@/components/library/desktop/LibraryViewsSelector";
import { LibraryCollectionHeader } from "#@/components/library/collection/LibraryCollectionHeader";
import { LibraryCollectionReorderProvider } from "#@/components/library/collection/LibraryCollectionReorderProvider";
import { LibraryReorderBanner } from "#@/components/library/collection/LibraryReorderBanner";
import { LibraryContent } from "#@/components/library/screen/LibraryContent";
import { LibraryBulkActionBar } from "#@/components/library/actions/LibraryBulkActionBar";

/**
 * Minimum available width inside the library container before the rail opens
 * inline by default. When the global Dock is expanded at 1280 px, the container
 * is ~936 px wide so the rail stays collapsed as an overlay; collapsing the
 * Dock (~1112 px) or widening to 1440 px (~1096 px) opens it inline.
 */
export const LIBRARY_INLINE_SIDEBAR_MIN_WIDTH = 1024;

/**
 * Desktop/tablet shell: the rail from the laptop tier up (overlaid and
 * collapsed by default whenever the container is narrower than 1024 px or on
 * the 1024–1279 laptop tier), the "Visões" selector on tablets, then header
 * (library or collection), toolbar, active chips, reorder banner and content.
 * The empty owner library hides the toolbar and the chip row.
 */
export interface LibraryDesktopLayoutProps {
  className?: string;
}

export function LibraryDesktopLayout({ className }: LibraryDesktopLayoutProps) {
  const {
    breakpoint,
    collectionId,
    reorderMode,
    isOwner,
    query,
    librarySummary,
    panelEntry,
  } = useLibrary();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const [sidebarOverride, setSidebarOverride] = useState<boolean | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (typeof width === "number" && width > 0) {
        setContainerWidth(Math.round(width));
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const canShowSidebar = hasLibrarySidebar(breakpoint);
  const hasInlineRoom =
    breakpoint === "desktop" &&
    (containerWidth == null ||
      containerWidth >= LIBRARY_INLINE_SIDEBAR_MIN_WIDTH);

  // The layout tier and inline capacity decide the default rail state; a
  // manual toggle lasts until either changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the rail state when the layout tier or available width tier changes
    setSidebarOverride(null);
  }, [breakpoint, hasInlineRoom]);

  // W4: with the game panel open at ≥ 1280 px the rail auto-collapses and the
  // toolbar offers the toggle to reopen it. `sidebarOverride` keeps the user's
  // own state, so closing the panel restores it.
  const autoCollapsed = hasInlineRoom && panelEntry != null;
  const sidebarOpen =
    canShowSidebar && (sidebarOverride ?? (hasInlineRoom && !autoCollapsed));
  // Re-opening the rail when the container is tight (or while the panel shrinks
  // the grid) overlays the content instead of squeezing the toolbar and grid.
  const overlaySidebar =
    !hasInlineRoom || (autoCollapsed && sidebarOverride === true);

  const hasFilters =
    countActiveLibraryFilters(query) > 0 || query.search.trim().length > 0;
  const isEmptyOwner =
    isOwner &&
    collectionId == null &&
    librarySummary != undefined &&
    librarySummary.total === 0 &&
    !hasFilters;

  const content = (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      {collectionId ? <LibraryCollectionHeader /> : <LibraryHeader />}
      {breakpoint === "tablet" ? <LibraryViewsSelector /> : null}
      {!isEmptyOwner ? (
        <>
          <LibraryToolbar
            showSidebarToggle={canShowSidebar && !sidebarOpen}
            onOpenSidebar={
              canShowSidebar ? () => setSidebarOverride(true) : undefined
            }
          />
          <LibraryActiveFilters />
        </>
      ) : null}
      {reorderMode && isOwner ? (
        <LibraryReorderBanner showDone={false} />
      ) : null}
      <LibraryContent />
      <LibraryBulkActionBar />
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={cn("relative flex w-full items-start gap-6", className)}
      data-slot="library-desktop-layout"
    >
      {sidebarOpen && !overlaySidebar ? (
        <LibrarySidebar
          variant="inline"
          onCollapsedChange={() => setSidebarOverride(false)}
        />
      ) : null}

      {sidebarOpen && overlaySidebar ? (
        <>
          <div
            aria-hidden
            className="fixed inset-0 z-30 bg-media-scrim/40"
            onClick={() => setSidebarOverride(false)}
          />
          <div className="absolute inset-y-0 left-0 z-40">
            <LibrarySidebar
              variant="overlay"
              className="sticky top-[72px]"
              onCollapsedChange={() => setSidebarOverride(false)}
            />
          </div>
        </>
      ) : null}

      {collectionId ? (
        <LibraryCollectionReorderProvider>
          {content}
        </LibraryCollectionReorderProvider>
      ) : (
        content
      )}
    </div>
  );
}
