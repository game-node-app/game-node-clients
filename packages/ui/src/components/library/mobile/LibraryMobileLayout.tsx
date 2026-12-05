import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useActiveLibraryChips } from "#@/components/library/desktop/useActiveLibraryChips";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { useIsLibraryHidden } from "#@/components/library/hooks/useIsLibraryHidden";
import { LibraryContent } from "#@/components/library/screen/LibraryContent";
import { LibraryCollectionHeader } from "#@/components/library/collection/LibraryCollectionHeader";
import { LibraryReorderBanner } from "#@/components/library/collection/LibraryReorderBanner";
import { LibrarySelectionHeader } from "#@/components/library/actions/LibrarySelectionHeader";
import { LibraryMobileSelectionBar } from "#@/components/library/actions/LibraryMobileSelectionBar";
import { LibraryMobileSegment } from "./LibraryMobileSegment";
import { LibraryMobileStatusChips } from "./LibraryMobileStatusChips";
import { LibraryMobileControls } from "./LibraryMobileControls";
import { LibraryMobileActiveFilters } from "./LibraryMobileActiveFilters";
import { LibraryMobileCollectionsTab } from "./LibraryMobileCollectionsTab";
import { LibraryMobileFab } from "./LibraryMobileFab";

/**
 * Mobile library layout (design.md §1 mobile/, Figma M1–M7): segment, status
 * chips, search/filters/sort, active chips and the results line, then the
 * grid/list through `LibraryContent`. Collection pages swap the segment for
 * the collection header and render the reorder banner; the collections tab
 * swaps the listing for saved views and collection mosaics.
 */
export interface LibraryMobileLayoutProps {
  className?: string;
}

export function LibraryMobileLayout({ className }: LibraryMobileLayoutProps) {
  const {
    ownerId,
    collectionId,
    isOwner,
    query,
    selectionMode,
    reorderMode,
    librarySummary,
  } = useLibrary();

  const hidden = useIsLibraryHidden(ownerId);
  const collectionsTab =
    collectionId == null && query.tab === "collections" && !hidden.isHidden;
  const chips = useActiveLibraryChips();
  const isEmptyOwner =
    isOwner &&
    collectionId == null &&
    librarySummary != undefined &&
    librarySummary.total === 0 &&
    chips.length === 0;
  const showControls = !isEmptyOwner && !hidden.isHidden;

  const entriesQuery = useLibraryEntries({
    ownerId,
    collectionId,
    query,
    enabled: !collectionsTab && !isEmptyOwner && !hidden.isHidden,
  });
  const total = entriesQuery.totalItems;

  return (
    <div
      className={cn("relative flex w-full flex-col gap-3 pb-4", className)}
      data-slot="library-mobile-layout"
    >
      {selectionMode && isOwner ? (
        <LibrarySelectionHeader matchingTotal={total} />
      ) : null}

      {collectionId != null ? (
        <LibraryCollectionHeader />
      ) : !hidden.isHidden ? (
        <LibraryMobileSegment />
      ) : null}

      {!collectionsTab ? (
        <>
          {collectionId == null && showControls ? (
            <LibraryMobileStatusChips />
          ) : null}
          {showControls ? <LibraryMobileControls /> : null}
          {showControls ? <LibraryMobileActiveFilters total={total} /> : null}
        </>
      ) : null}

      {reorderMode ? <LibraryReorderBanner /> : null}

      {collectionsTab ? <LibraryMobileCollectionsTab /> : <LibraryContent />}

      {!selectionMode && !reorderMode ? (
        <LibraryMobileFab collectionsTab={collectionsTab} />
      ) : null}

      {selectionMode && isOwner ? (
        <LibraryMobileSelectionBar matchingTotal={total} />
      ) : null}
    </div>
  );
}
