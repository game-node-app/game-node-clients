import { useMemo, useRef, useState, type MouseEvent } from "react";
import { Skeleton } from "@mantine/core";
import {
  BulkStatusActionDto,
  type CollectionEntry,
  type CollectionEntryListItemDto,
} from "@repo/wrapper/server";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryBulkAction } from "#@/components/library/hooks/useLibraryBulkAction";
import { useLibraryEntryNavigation } from "#@/components/library/hooks/useLibraryEntryNavigation";
import type { LibraryItem } from "#@/components/library/hooks/useLibraryItems";
import { useOwnEntriesForGames } from "#@/components/library/hooks/useOwnEntriesForGames";
import { LibraryCoverCard } from "#@/components/library/primitives/LibraryCoverCard";
import { PlatformIcon } from "#@/components/library/filters/groups/PlatformIcon";
import { countActiveLibraryFilters } from "#@/components/library/state/libraryQuery";
import {
  LibraryCoverQuickActions,
  LibraryVisitorCoverActions,
} from "#@/components/library/actions/LibraryCoverQuickActions";
import { LibraryEntryContextMenu } from "#@/components/library/actions/LibraryEntryContextMenu";
import { LibraryQuickActionsSheet } from "#@/components/library/actions/LibraryQuickActionsSheet";
import { useLibraryEntryShortcuts } from "#@/components/library/actions/useLibraryEntryShortcuts";
import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal";
import type { LibraryEntryStatus } from "#@/components/library/state/libraryQuery";
import type { LibraryCoverSize } from "#@/components/library/state/presets";
import type { TGameOrSearchGame } from "#@/components/game/util/types";

const LONG_PRESS_MS = 500;

const SKELETON_TONE = "[&::after]:!bg-nav-raised";

const COVER_MIN_WIDTH: Record<LibraryCoverSize, number> = {
  s: 140,
  m: 180,
  l: 220,
  xl: 280,
};

function CoverCardSkeleton({ size }: { size: LibraryCoverSize }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5" aria-hidden>
      <Skeleton
        className={cn("aspect-[3/4] w-full rounded-md", SKELETON_TONE)}
      />
      {size !== "s" ? (
        <>
          <Skeleton
            height={10}
            width="70%"
            radius={4}
            className={SKELETON_TONE}
          />
          <Skeleton
            height={8}
            width="44%"
            radius={4}
            className={SKELETON_TONE}
          />
        </>
      ) : null}
    </div>
  );
}

interface LibraryCoverGridItemProps {
  item: LibraryItem;
  isMobile: boolean;
  /** 1-based position in a custom-ordered collection, when it is meaningful. */
  rank?: number;
  ownEntry: CollectionEntry | undefined;
  /** Opens the entry page, saving the listing context first. */
  onNavigate: (entry: CollectionEntryListItemDto) => void;
  onOpenContextMenu: (
    item: LibraryItem,
    position: { x: number; y: number },
  ) => void;
  onOpenQuickActions: (entry: CollectionEntryListItemDto) => void;
  onAddToLibrary: (gameId: number) => void;
  onChangeOwnStatus: (entryId: string, status: LibraryEntryStatus) => void;
}

/**
 * One interactive cover: click behaviour (selection or entry page), hover
 * quick actions, right-click/long-press menus and the owner keyboard
 * shortcuts. Presentational state comes from the display preferences.
 */
function LibraryCoverGridItem({
  item,
  isMobile,
  rank,
  ownEntry,
  onNavigate,
  onOpenContextMenu,
  onOpenQuickActions,
  onAddToLibrary,
  onChangeOwnStatus,
}: LibraryCoverGridItemProps) {
  const {
    isOwner,
    viewerId,
    selectionMode,
    isEntrySelected,
    toggleSelectedEntry,
    panelEntry,
    displayPrefs,
  } = useLibrary();
  const gridPrefs = displayPrefs.grid;
  const shortcuts = useLibraryEntryShortcuts(item);
  const longPressTimer = useRef<number | null>(null);
  const suppressClick = useRef(false);

  const { entry, game } = item;
  const displayGame = (game ?? entry.game) as unknown as TGameOrSearchGame;
  const platform = entry.ownedPlatforms?.[0];

  const clearLongPress = () => {
    if (longPressTimer.current != null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handlePointerDown = () => {
    if (!isOwner || !isMobile) return;
    clearLongPress();
    longPressTimer.current = window.setTimeout(() => {
      longPressTimer.current = null;
      suppressClick.current = true;
      if (selectionMode) {
        if (!isEntrySelected(entry.id)) toggleSelectedEntry(entry.id);
        return;
      }
      onOpenQuickActions(entry);
    }, LONG_PRESS_MS);
  };

  const handleOpen = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }

    if (isOwner && selectionMode) {
      toggleSelectedEntry(entry.id);
      return;
    }

    // One click has one destination (Figma §05 W7′): the entry page. The
    // quick-edit panel opens only from an explicit gesture (`E`/Space, the
    // cover menu or the quick actions sheet).
    onNavigate(entry);
  };

  const handleContextMenu = (event: MouseEvent<HTMLElement>) => {
    if (!isOwner) return;
    event.preventDefault();
    if (isMobile) return;
    onOpenContextMenu(item, { x: event.clientX, y: event.clientY });
  };

  const visitorStatus = isOwner
    ? undefined
    : ownEntry != undefined
      ? (ownEntry.status as LibraryEntryStatus)
      : viewerId != undefined
        ? null
        : undefined;
  const visitorActions =
    visitorStatus !== undefined ? (
      <LibraryVisitorCoverActions
        status={visitorStatus}
        onStatusChange={
          ownEntry != undefined
            ? (status) => onChangeOwnStatus(ownEntry.id, status)
            : undefined
        }
        onAddToLibrary={
          ownEntry == undefined ? () => onAddToLibrary(entry.gameId) : undefined
        }
      />
    ) : undefined;

  return (
    <div
      className="min-w-0"
      onKeyDown={isOwner ? shortcuts.onKeyDown : undefined}
      data-slot="library-cover-grid-item"
    >
      <LibraryCoverCard
        game={displayGame}
        size={isMobile ? "s" : gridPrefs.coverSize}
        mobile={isMobile}
        title={entry.game?.name ?? game?.name}
        status={entry.status as LibraryEntryStatus}
        isFavorite={entry.isFavorite}
        rating={entry.rating}
        playtimeSeconds={entry.playtimeSeconds}
        platform={platform?.abbreviation || platform?.name}
        platformIcon={
          platform && !isMobile ? (
            <PlatformIcon
              name={platform.name}
              abbreviation={platform.abbreviation}
              size={12}
              className="text-dimmed-1"
            />
          ) : undefined
        }
        rank={rank}
        active={panelEntry?.id === entry.id}
        showTitle={gridPrefs.cover.title}
        showStatus={gridPrefs.cover.status}
        showPlaytime={gridPrefs.cover.platformAndPlaytime}
        showRating={gridPrefs.cover.rating}
        showFavorite={gridPrefs.cover.favorite}
        selectable={isOwner}
        selectionMode={isOwner && selectionMode}
        selected={isOwner && isEntrySelected(entry.id)}
        onSelectedChange={() => toggleSelectedEntry(entry.id)}
        quickActions={
          isOwner && gridPrefs.cover.quickActions ? (
            <LibraryCoverQuickActions item={item} />
          ) : undefined
        }
        visitorActions={visitorActions}
        onOpen={handleOpen}
        onContextMenu={handleContextMenu}
        onPointerDown={handlePointerDown}
        onPointerUp={clearLongPress}
        onPointerLeave={clearLongPress}
        onPointerCancel={clearLongPress}
        className="h-full"
      />
    </div>
  );
}

export interface LibraryCoverGridProps {
  items: LibraryItem[];
  /** Number of skeleton covers appended while the next page loads. */
  loadingCount?: number;
  /**
   * Ids of every loaded entry for the entry-page navigation context. Defaults
   * to the rendered items (grouped sections pass their own full section ids).
   */
  entryIds?: string[];
  /** Total entries matching the listing. Defaults to the rendered item count. */
  totalCount?: number;
  className?: string;
}

/**
 * Presentational cover grid used by the paged listing and by every grouped
 * section: applies the display preferences (cover size, density, mobile
 * columns and visible fields), selection and the visitor overlay.
 */
export function LibraryCoverGrid({
  items,
  loadingCount = 0,
  entryIds,
  totalCount,
  className,
}: LibraryCoverGridProps) {
  const { breakpoint, displayPrefs, isOwner, collectionId, query } =
    useLibrary();
  const gridPrefs = displayPrefs.grid;
  const isMobile = breakpoint === "mobile";
  const navigateToEntry = useLibraryEntryNavigation();
  const loadedEntryIds = useMemo(
    () => entryIds ?? items.map((item) => item.entry.id),
    [entryIds, items],
  );
  const entryTotal = totalCount ?? items.length;
  // A custom-ordered collection is a ranked list ("in the order I finished
  // them"), so the position is information. It only holds for the unfiltered
  // list in its own order.
  const showRank =
    collectionId != null &&
    query.sort === "userCustom" &&
    query.dir === "asc" &&
    query.search.trim().length === 0 &&
    countActiveLibraryFilters(query) === 0;
  const bulkAction = useLibraryBulkAction();
  const [contextMenu, setContextMenu] = useState<{
    item: LibraryItem;
    position: { x: number; y: number };
  } | null>(null);
  const [quickActionsEntry, setQuickActionsEntry] =
    useState<CollectionEntryListItemDto | null>(null);
  const [addGameId, setAddGameId] = useState<number | null>(null);

  const gameIds = useMemo(
    () => items.map((item) => item.entry.gameId),
    [items],
  );
  const ownEntries = useOwnEntriesForGames(gameIds, {
    enabled: !isOwner,
  });

  const density = gridPrefs.density === "compact";
  const gridStyle = isMobile
    ? {
        gridTemplateColumns: `repeat(${gridPrefs.mobileColumns}, minmax(0, 1fr))`,
      }
    : {
        gridTemplateColumns: `repeat(auto-fill, minmax(${COVER_MIN_WIDTH[gridPrefs.coverSize]}px, 1fr))`,
      };

  return (
    <div className={cn("flex w-full flex-col gap-4", className)}>
      <div
        className={cn(
          "grid w-full items-start",
          isMobile
            ? density
              ? "gap-x-2 gap-y-3"
              : "gap-x-[9px] gap-y-[14px]"
            : density
              ? "gap-x-2.5 gap-y-4"
              : "gap-x-3.5 gap-y-6",
        )}
        style={gridStyle}
        data-slot="library-cover-grid"
      >
        {items.map((item, index) => (
          <LibraryCoverGridItem
            key={item.entry.id}
            item={item}
            isMobile={isMobile}
            rank={showRank ? index + 1 : undefined}
            ownEntry={ownEntries.entriesByGameId.get(item.entry.gameId)}
            onNavigate={(entry) =>
              navigateToEntry(entry, {
                entryIds: loadedEntryIds,
                totalCount: entryTotal,
              })
            }
            onOpenContextMenu={(target, position) =>
              setContextMenu({ item: target, position })
            }
            onOpenQuickActions={(entry) => setQuickActionsEntry(entry)}
            onAddToLibrary={(gameId) => setAddGameId(gameId)}
            onChangeOwnStatus={(entryId, status) => {
              bulkAction.mutate(
                {
                  entryIds: [entryId],
                  action: {
                    type: BulkStatusActionDto.type.STATUS,
                    status: status as BulkStatusActionDto.status,
                  },
                },
                {
                  onSuccess: () => {
                    void ownEntries.invalidate();
                  },
                },
              );
            }}
          />
        ))}
        {Array.from({ length: loadingCount }, (_, index) => (
          <CoverCardSkeleton
            key={`skeleton-${index}`}
            size={isMobile ? "s" : gridPrefs.coverSize}
          />
        ))}
      </div>

      {isOwner ? (
        <>
          <LibraryEntryContextMenu
            item={contextMenu?.item ?? null}
            position={contextMenu?.position ?? null}
            onClose={() => setContextMenu(null)}
          />
          <LibraryQuickActionsSheet
            entry={quickActionsEntry}
            opened={quickActionsEntry != null}
            onClose={() => setQuickActionsEntry(null)}
          />
        </>
      ) : (
        <CollectionEntryEditModal
          opened={addGameId != null}
          onClose={() => setAddGameId(null)}
          gameId={addGameId ?? 0}
        />
      )}
    </div>
  );
}
