import type { ImporterItem, ImporterRowStatus } from "@repo/ui";
import { useEffect, useRef } from "react";
import { MobileImporterGameRow } from "./MobileImporterGameRow";

export const MOBILE_IMPORTER_ROW_HEIGHT = 70;
export const MOBILE_IMPORTER_ROW_GAP = 2;
export const MOBILE_IMPORTER_ROW_STRIDE =
  MOBILE_IMPORTER_ROW_HEIGHT + MOBILE_IMPORTER_ROW_GAP;

/** Rows rendered beyond the viewport on each side. */
const OVERSCAN_ROWS = 4;
/** Below this size every row is mounted: no virtualization needed. */
const SMALL_LIST_SIZE = 20;
/** jsdom and the first paint report a 0px viewport; use a phone-sized guess. */
const FALLBACK_VIEWPORT_HEIGHT = 720;
/** Position inside the list that triggers the next page request. */
const PREFETCH_THRESHOLD = 0.6;

interface Props {
  items: ImporterItem[];
  scrollTop: number;
  viewportHeight: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  onToggleGame: (gameId: number) => void;
  isSelected: (gameId: number) => boolean;
  getRowState: (gameId: number) => ImporterRowStatus;
}

/**
 * Fixed-stride virtual list for the importer queue. Rows are absolutely
 * positioned inside a container with the full scroll height, so only the
 * ~12–20 rows around the viewport are mounted. Small lists and environments
 * without layout (jsdom) render up to 20 rows directly, which keeps the first
 * render and unit tests useful.
 */
export function MobileImporterVirtualizedList({
  items,
  scrollTop,
  viewportHeight,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  onToggleGame,
  isSelected,
  getRowState,
}: Props) {
  const totalHeight = items.length * MOBILE_IMPORTER_ROW_STRIDE;
  const effectiveViewportHeight =
    viewportHeight > 0 ? viewportHeight : FALLBACK_VIEWPORT_HEIGHT;
  const renderAllRows = items.length <= SMALL_LIST_SIZE || viewportHeight <= 0;

  const firstVisibleIndex = Math.floor(scrollTop / MOBILE_IMPORTER_ROW_STRIDE);
  const startIndex = renderAllRows
    ? 0
    : Math.max(0, firstVisibleIndex - OVERSCAN_ROWS);
  const endIndex = renderAllRows
    ? Math.min(items.length, SMALL_LIST_SIZE)
    : Math.min(
        items.length,
        firstVisibleIndex +
          Math.ceil(effectiveViewportHeight / MOBILE_IMPORTER_ROW_STRIDE) +
          OVERSCAN_ROWS,
      );

  const visibleItems = items.slice(startIndex, endIndex);

  // Request the next page once the user is 60% through the loaded queue.
  // The ref remembers which item count already requested a page so a
  // rerender cannot fire the same request twice.
  const prefetchedAtLengthRef = useRef(-1);

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || items.length === 0) return;

    const progress =
      (scrollTop + effectiveViewportHeight) / Math.max(totalHeight, 1);
    if (progress < PREFETCH_THRESHOLD) return;
    if (prefetchedAtLengthRef.current === items.length) return;

    prefetchedAtLengthRef.current = items.length;
    onLoadMore();
  }, [
    scrollTop,
    effectiveViewportHeight,
    totalHeight,
    items.length,
    hasNextPage,
    isFetchingNextPage,
    onLoadMore,
  ]);

  return (
    <div
      className="relative w-full"
      style={{ height: totalHeight }}
      data-testid="mobile-importer-list"
    >
      {visibleItems.map((item, offset) => {
        const index = startIndex + offset;

        return (
          <div
            key={item.gameId}
            className="absolute inset-x-0 top-0"
            style={{
              transform: `translateY(${index * MOBILE_IMPORTER_ROW_STRIDE}px)`,
            }}
          >
            <MobileImporterGameRow
              item={item}
              selected={isSelected(item.gameId)}
              rowState={getRowState(item.gameId)}
              onToggle={onToggleGame}
            />
          </div>
        );
      })}
    </div>
  );
}
