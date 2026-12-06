import { useEffect, useRef } from "react";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { useLibraryItems } from "#@/components/library/hooks/useLibraryItems";
import { LibraryLoadingState } from "#@/components/library/primitives/LibraryLoadingState";
import { LibraryEndOfList } from "#@/components/library/primitives/LibraryEndOfList";
import { LibraryCoverGrid } from "./LibraryCoverGrid";

export interface LibraryGridProps {
  className?: string;
}

/**
 * Paged grid layout: infinite listing (30 per page), covers rendered through
 * `LibraryCoverGrid`, auto-load when the sentinel enters the viewport and the
 * "Load more" footer as the accessible fallback.
 */
export function LibraryGrid({ className }: LibraryGridProps) {
  const { ownerId, collectionId, query, breakpoint, displayPrefs } =
    useLibrary();
  const entriesQuery = useLibraryEntries({ ownerId, collectionId, query });
  const { items } = useLibraryItems(entriesQuery.entries, ownerId);
  const {
    entries,
    totalItems,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    isLoading,
  } = entriesQuery;
  const sentinelRef = useRef<HTMLDivElement>(null);

  const isMobile = breakpoint === "mobile";
  const skeletonColumns = isMobile ? displayPrefs.grid.mobileColumns : 5;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (observed) => {
        if (
          observed.some((item) => item.isIntersecting) &&
          !isFetchingNextPage
        ) {
          void fetchNextPage();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  if (isLoading) {
    return (
      <LibraryLoadingState columns={skeletonColumns} className={className} />
    );
  }

  return (
    <div className={cn("flex w-full flex-col gap-4", className)}>
      <LibraryCoverGrid
        items={items}
        entryIds={entries.map((entry) => entry.id)}
        totalCount={totalItems}
        loadingCount={isFetchingNextPage ? skeletonColumns : 0}
      />
      {hasNextPage ? (
        <div ref={sentinelRef} aria-hidden className="h-px w-full" />
      ) : null}
      <LibraryEndOfList
        loaded={entries.length}
        total={totalItems}
        onLoadMore={hasNextPage ? () => void fetchNextPage() : undefined}
        isLoadingMore={isFetchingNextPage}
      />
    </div>
  );
}
