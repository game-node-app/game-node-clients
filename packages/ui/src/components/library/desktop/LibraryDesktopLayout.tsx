import { useEffect, useState } from "react";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import {
  hasLibrarySidebar,
  type LibraryBreakpoint,
} from "#@/components/library/hooks/useLibraryBreakpoint";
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
 * Desktop/tablet shell: the rail from the laptop tier up (overlaid and
 * collapsed by default at 1024–1279), the "Visões" selector on tablets, then
 * header (library or collection), toolbar, active chips, reorder banner and
 * content. The empty owner library hides the toolbar and the chip row.
 */
export interface LibraryDesktopLayoutProps {
  className?: string;
}

function defaultSidebarOpen(breakpoint: LibraryBreakpoint): boolean {
  return breakpoint === "desktop";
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
  const [sidebarOverride, setSidebarOverride] = useState<boolean | null>(null);

  // The tier decides the default rail state; a manual toggle lasts until it changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the rail state when the layout tier changes
    setSidebarOverride(null);
  }, [breakpoint]);

  const canShowSidebar = hasLibrarySidebar(breakpoint);
  // W4: with the game panel open at ≥ 1280 px the rail auto-collapses and the
  // toolbar offers the toggle to reopen it. `sidebarOverride` keeps the user's
  // own state, so closing the panel restores it (default open on desktop,
  // collapsed on laptop).
  const autoCollapsed = breakpoint === "desktop" && panelEntry != null;
  const sidebarOpen =
    canShowSidebar &&
    (sidebarOverride ?? (defaultSidebarOpen(breakpoint) && !autoCollapsed));
  // Re-opening the rail while the panel shrinks the grid leaves no room to
  // push it, so it overlays the content like the laptop tier.
  const overlaySidebar =
    breakpoint === "laptop" ||
    (breakpoint === "desktop" && autoCollapsed && sidebarOverride === true);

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
      className={cn("relative flex w-full items-start gap-4", className)}
      data-slot="library-desktop-layout"
    >
      {sidebarOpen && breakpoint === "desktop" && !overlaySidebar ? (
        <LibrarySidebar onCollapsedChange={() => setSidebarOverride(false)} />
      ) : null}

      {sidebarOpen && overlaySidebar ? (
        <>
          <div
            aria-hidden
            className="absolute inset-0 z-30 bg-media-scrim/40"
            onClick={() => setSidebarOverride(false)}
          />
          <div className="absolute inset-y-0 left-0 z-40">
            <LibrarySidebar
              className="max-h-[calc(100dvh-8rem)] overflow-y-auto shadow-2xl"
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
