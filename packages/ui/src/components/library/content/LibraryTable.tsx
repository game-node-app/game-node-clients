import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Skeleton } from "@mantine/core";
import {
  IconArrowDown,
  IconArrowUp,
  IconDots,
  IconEye,
  IconLock,
  IconUsers,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { useLibraryEntryNavigation } from "#@/components/library/hooks/useLibraryEntryNavigation";
import {
  useLibraryItems,
  type LibraryItem,
} from "#@/components/library/hooks/useLibraryItems";
import { PlatformIcon } from "#@/components/library/filters/groups/PlatformIcon";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { LibraryCheckbox } from "#@/components/library/primitives/LibraryCheckbox";
import { LibraryEndOfList } from "#@/components/library/primitives/LibraryEndOfList";
import { LibraryErrorState } from "#@/components/library/primitives/LibraryErrorState";
import { LibraryEmptyState } from "#@/components/library/primitives/LibraryEmptyState";
import { LibraryNoResultsState } from "#@/components/library/primitives/LibraryNoResultsState";
import { LibraryStars } from "#@/components/library/primitives/LibraryStars";
import { LibraryStatusPill } from "#@/components/library/primitives/LibraryStatusPill";
import { LibraryTableRowShell } from "#@/components/library/primitives/LibraryTableRowShell";
import { LibraryEntryActionsMenu } from "#@/components/library/actions/LibraryEntryActionsMenu";
import { LibraryEntryContextMenu } from "#@/components/library/actions/LibraryEntryContextMenu";
import { useLibraryEntryShortcuts } from "#@/components/library/actions/useLibraryEntryShortcuts";
import {
  hasActiveLibraryFilters,
  type LibraryTableColumn,
} from "#@/components/library/state";
import { getDefaultLibrarySortDirection } from "#@/components/library/state/presets";
import type { LibrarySortKey } from "#@/components/library/state/presets";
import { cn } from "#@/util";
import {
  formatLibraryDate,
  getLibraryGameDeveloper,
  getLibraryGameYear,
  getLibraryPlaytimeHours,
} from "#@/components/library/util/formatLibraryEntry";

export interface LibraryTableProps {
  className?: string;
  /**
   * Embeds a fixed list of items instead of reading the listing (grouped
   * sections). Paging, the header and the end-of-list footer are omitted
   * unless explicitly enabled.
   */
  items?: LibraryItem[];
  /** Shows the column header. Defaults to true when the table fetches. */
  showHeader?: boolean;
  /** Shows the progress/load-more footer. Defaults to true when fetching. */
  showEndOfList?: boolean;
  /** Total entries of the embedded list (grouped sections), for the entry page. */
  totalCount?: number;
}

// Sized to their content ("Em andamento", five 12px stars, "17 nov 2026") so
// the flexible "Game" column keeps room for real titles next to an expanded
// app dock and the library rail.
const COLUMN_WIDTHS: Record<LibraryTableColumn, string> = {
  status: "w-[112px] shrink-0",
  platforms: "w-[92px] shrink-0",
  rating: "w-[68px] shrink-0",
  playtime: "w-[56px] shrink-0",
  addedAt: "w-[92px] shrink-0",
  finishedAt: "w-[92px] shrink-0",
  releaseDate: "w-[92px] shrink-0",
  collections: "w-[128px] shrink-0",
  visibility: "w-[24px] shrink-0",
};

const COLUMN_LABEL_KEYS = {
  status: "library.columns.status",
  platforms: "library.columns.platforms",
  rating: "library.columns.rating",
  playtime: "library.columns.playtime",
  addedAt: "library.columns.addedAt",
  finishedAt: "library.columns.finishedAt",
  releaseDate: "library.columns.releaseDate",
  collections: "library.columns.collections",
  visibility: "library.columns.visibility",
} as const satisfies Record<LibraryTableColumn, string>;

/** Compact header label where the full one would not fit (Figma "TEMPO"). */
// The playtime header uses `library.columns.playtimeShort`; see the header.

/** Columns backed by a server `orderBy` key. */
const COLUMN_SORT_KEYS: Partial<Record<LibraryTableColumn, LibrarySortKey>> = {
  rating: "rating",
  playtime: "playtime",
  addedAt: "addedDate",
  releaseDate: "releaseDate",
};

const VISIBILITY_ICONS = {
  public: IconEye,
  followers: IconUsers,
  private: IconLock,
} as const;

/**
 * Table layout (design.md §1 content/, Figma W2): fixed "Game" column, the
 * user's columns from the display preferences, sortable headers, selection,
 * the ⋯ row menu, right-click menu and infinite scrolling. Below 768 px the
 * table is replaced by `LibraryList`.
 */
export function LibraryTable({
  className,
  items,
  showHeader,
  showEndOfList,
  totalCount,
}: LibraryTableProps) {
  const { t } = useTranslation();
  const {
    ownerId,
    collectionId,
    query,
    isOwner,
    selection,
    selectionMode,
    setSelection,
    setSelectionMode,
    clearSelection,
    isEntrySelected,
    toggleSelectedEntry,
    panelEntry,
    resetFilters,
    patchQuery,
    displayPrefs: allDisplayPrefs,
  } = useLibrary();
  const displayPrefs = allDisplayPrefs.table;
  const navigateToEntry = useLibraryEntryNavigation();
  const embedded = items != null;

  const entriesQuery = useLibraryEntries({
    ownerId,
    collectionId,
    query,
    enabled: !embedded,
  });
  const { items: fetchedItems } = useLibraryItems(
    embedded ? [] : entriesQuery.entries,
    ownerId,
  );
  const entries = embedded
    ? items.map((item) => item.entry)
    : entriesQuery.entries;
  const resolvedItems = embedded ? items : fetchedItems;

  const visibleColumns = useMemo(
    () =>
      displayPrefs.columns.filter(
        (column) => !displayPrefs.hiddenColumns.includes(column),
      ),
    [displayPrefs.columns, displayPrefs.hiddenColumns],
  );

  const [contextMenu, setContextMenu] = useState<{
    item: LibraryItem;
    position: { x: number; y: number };
  } | null>(null);

  // Infinite scroll: the footer button remains as a manual fallback.
  const { hasNextPage, isFetchingNextPage, fetchNextPage, totalItems } =
    entriesQuery;
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (embedded) return;
    const node = sentinelRef.current;
    if (!node || !hasNextPage) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (observed) => {
        if (!observed.some((entry) => entry.isIntersecting)) return;
        if (isFetchingNextPage) return;
        void fetchNextPage();
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [embedded, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const loadedIds = entries.map((entry) => entry.id);
  const selectedLoaded = loadedIds.filter(isEntrySelected).length;
  const allLoadedSelected =
    selection.allMatching ||
    (loadedIds.length > 0 && selectedLoaded === loadedIds.length);
  const someSelected = selection.allMatching || selectedLoaded > 0;

  const toggleAllLoaded = (checked: boolean) => {
    if (!checked) {
      clearSelection();
      return;
    }
    setSelection({ entryIds: loadedIds, allMatching: false });
    if (!selectionMode) setSelectionMode(true);
  };

  const headerVisible = showHeader ?? !embedded;
  const footerVisible = !embedded && (showEndOfList ?? true);

  const handleOpen = (entry: CollectionEntryListItemDto) => {
    if (selectionMode) {
      toggleSelectedEntry(entry.id);
      return;
    }
    // One click, one destination: the row always opens the entry page; Quick
    // edit is the explicit `E`/Space/menu action (Figma §05 W7′/W9′).
    navigateToEntry(entry, {
      entryIds: loadedIds,
      totalCount: embedded ? (totalCount ?? entries.length) : totalItems,
    });
  };

  const sortBy = (sortKey: LibrarySortKey) => {
    const dir =
      query.sort === sortKey
        ? query.dir === "asc"
          ? "desc"
          : "asc"
        : getDefaultLibrarySortDirection(sortKey);
    patchQuery({ sort: sortKey, dir });
  };

  const handleSort = (column: LibraryTableColumn) => {
    const sortKey = COLUMN_SORT_KEYS[column];
    if (!sortKey) return;
    sortBy(sortKey);
  };

  if (!embedded && entriesQuery.isLoading && entries.length === 0) {
    return (
      <div className={cn("flex w-full flex-col gap-1", className)}>
        <TableLoadingRows columns={visibleColumns} />
      </div>
    );
  }

  if (!embedded && entriesQuery.isError) {
    return (
      <LibraryErrorState
        onRetry={() => void entriesQuery.refetch()}
        className={className}
      />
    );
  }

  if (!embedded && !entriesQuery.isLoading && entries.length === 0) {
    if (hasActiveLibraryFilters(query)) {
      return (
        <LibraryNoResultsState onClear={resetFilters} className={className} />
      );
    }
    return isOwner ? <LibraryEmptyState className={className} /> : null;
  }

  return (
    <div
      className={cn("flex w-full flex-col gap-1", className)}
      data-slot="library-table"
    >
      <div className="w-full overflow-x-auto">
        <div className="flex min-w-[720px] flex-col gap-1">
          {headerVisible ? (
            <div
              role="row"
              className="flex h-9 w-full items-center gap-2.5 border-b border-nav-border px-3"
              data-slot="library-table-header"
            >
              {isOwner ? (
                <LibraryCheckbox
                  checked={allLoadedSelected}
                  indeterminate={someSelected && !allLoadedSelected}
                  onChange={toggleAllLoaded}
                  label={t("library.table.selectAll")}
                />
              ) : (
                <span className="size-4 shrink-0" aria-hidden />
              )}
              <span className="w-[33px] shrink-0" aria-hidden />
              <div className="min-w-[180px] flex-1">
                <TableHeaderButton
                  label={t("library.columns.game")}
                  active={query.sort === "title"}
                  direction={query.dir}
                  onSort={() => sortBy("title")}
                />
              </div>
              {visibleColumns.map((column) => (
                <div key={column} className={COLUMN_WIDTHS[column]}>
                  {COLUMN_SORT_KEYS[column] ? (
                    <TableHeaderButton
                      label={t(
                        column === "playtime"
                          ? "library.columns.playtimeShort"
                          : COLUMN_LABEL_KEYS[column],
                      )}
                      fullLabel={t(COLUMN_LABEL_KEYS[column])}
                      active={query.sort === COLUMN_SORT_KEYS[column]}
                      direction={query.dir}
                      onSort={() => handleSort(column)}
                    />
                  ) : (
                    <span className="text-[10px] font-semibold uppercase text-dimmed-1">
                      {column === "visibility" ? (
                        <span className="sr-only">
                          {t(COLUMN_LABEL_KEYS[column])}
                        </span>
                      ) : (
                        <span className="truncate">
                          {t(COLUMN_LABEL_KEYS[column])}
                        </span>
                      )}
                    </span>
                  )}
                </div>
              ))}
              <span className="w-[28px] shrink-0" aria-hidden />
            </div>
          ) : null}

          <div role="rowgroup" className="flex w-full flex-col gap-1">
            {resolvedItems.map((item) => (
              <LibraryTableRow
                key={item.entry.id}
                item={item}
                columns={visibleColumns}
                owner={isOwner}
                selected={isEntrySelected(item.entry.id)}
                active={panelEntry?.id === item.entry.id}
                onToggleSelected={() => toggleSelectedEntry(item.entry.id)}
                onOpen={() => handleOpen(item.entry)}
                onContextMenu={
                  isOwner
                    ? (event) => {
                        event.preventDefault();
                        setContextMenu({
                          item,
                          position: { x: event.clientX, y: event.clientY },
                        });
                      }
                    : undefined
                }
              />
            ))}
          </div>

          {!embedded && entriesQuery.isFetchingNextPage ? (
            <div className="flex flex-col gap-1" aria-hidden>
              <TableLoadingRows columns={visibleColumns} rows={1} />
            </div>
          ) : null}
        </div>
      </div>

      {footerVisible ? (
        <>
          <div ref={sentinelRef} aria-hidden className="h-px w-full" />
          <LibraryEndOfList
            loaded={entries.length}
            total={entriesQuery.totalItems}
            onLoadMore={
              entriesQuery.hasNextPage
                ? () => void entriesQuery.fetchNextPage()
                : undefined
            }
            isLoadingMore={entriesQuery.isFetchingNextPage}
          />
        </>
      ) : null}

      {isOwner ? (
        <LibraryEntryContextMenu
          item={contextMenu?.item ?? null}
          position={contextMenu?.position ?? null}
          onClose={() => setContextMenu(null)}
        />
      ) : null}
    </div>
  );
}

interface TableHeaderButtonProps {
  label: string;
  fullLabel?: string;
  active: boolean;
  direction: "asc" | "desc";
  onSort: () => void;
}

function TableHeaderButton({
  label,
  fullLabel,
  active,
  direction,
  onSort,
}: TableHeaderButtonProps) {
  const { t } = useTranslation();
  const Icon = direction === "asc" ? IconArrowUp : IconArrowDown;
  const ariaLabel = t("library.table.sortBy", {
    column: fullLabel ?? label,
  });

  return (
    <button
      type="button"
      onClick={onSort}
      aria-label={ariaLabel}
      data-active={active || undefined}
      className={cn(
        "flex max-w-full items-center gap-1 text-left text-[10px] font-semibold uppercase transition-colors",
        active ? "text-nav-text" : "text-dimmed-1 hover:text-nav-muted",
      )}
    >
      <span className="truncate">{label}</span>
      {active ? <Icon size={12} aria-hidden className="shrink-0" /> : null}
    </button>
  );
}

interface LibraryTableRowProps {
  item: LibraryItem;
  columns: LibraryTableColumn[];
  owner: boolean;
  selected: boolean;
  /** The row's entry is open in the game panel. */
  active?: boolean;
  onToggleSelected: () => void;
  onOpen: () => void;
  onContextMenu?: (event: MouseEvent<HTMLElement>) => void;
}

function LibraryTableRow({
  item,
  columns,
  owner,
  selected,
  active = false,
  onToggleSelected,
  onOpen,
  onContextMenu,
}: LibraryTableRowProps) {
  const { t } = useTranslation();
  const shortcuts = useLibraryEntryShortcuts(item);
  const { entry } = item;
  const game = item.game;
  const title = game?.name ?? entry.game.name;
  const year = getLibraryGameYear(game ?? entry.game);
  const developer = getLibraryGameDeveloper(game);
  const subtitle = [year, developer].filter(Boolean).join(" · ");

  const row = (
    <LibraryTableRowShell
      selected={selected}
      hovered={active}
      onOpen={onOpen}
      onKeyDown={owner ? shortcuts.onKeyDown : undefined}
      onContextMenu={onContextMenu}
      ariaLabel={title}
      className="group"
    >
      {owner ? (
        <span
          className="flex shrink-0 items-center"
          onClick={(event) => event.stopPropagation()}
        >
          <LibraryCheckbox
            checked={selected}
            onChange={onToggleSelected}
            label={t("library.table.selectRow", { title })}
          />
        </span>
      ) : (
        <span className="size-4 shrink-0" aria-hidden />
      )}

      <span className="w-[33px] shrink-0">
        {game ? (
          <TableRowCover game={game} />
        ) : (
          <Skeleton
            height={44}
            width={33}
            radius={4}
            className="[&::after]:!bg-nav-raised"
          />
        )}
      </span>

      <div className="flex min-w-[180px] flex-1 flex-col gap-0.5">
        <p
          className="truncate text-sm font-semibold text-nav-text"
          title={title}
        >
          {title}
        </p>
        <p className="truncate text-xs text-dimmed-1">{subtitle}</p>
      </div>

      {columns.map((column) => (
        <div key={column} className={COLUMN_WIDTHS[column]}>
          <TableRowCell column={column} item={item} />
        </div>
      ))}

      <span className="flex w-[28px] shrink-0 items-center justify-center">
        {owner ? (
          <LibraryEntryActionsMenu entry={entry}>
            <button
              type="button"
              aria-label={t("library.table.more", { title })}
              className="flex size-7 items-center justify-center rounded-md text-dimmed-1 transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              onClick={(event) => event.stopPropagation()}
            >
              <IconDots size={16} aria-hidden />
            </button>
          </LibraryEntryActionsMenu>
        ) : null}
      </span>
    </LibraryTableRowShell>
  );

  return row;
}

function TableRowCell({
  column,
  item,
}: {
  column: LibraryTableColumn;
  item: LibraryItem;
}) {
  const { t, i18n } = useTranslation();
  const { entry } = item;
  const locale = i18n.resolvedLanguage ?? "en";
  const playtimeHours = getLibraryPlaytimeHours(entry.playtimeSeconds);

  switch (column) {
    case "status":
      return <LibraryStatusPill status={entry.status} />;
    case "platforms":
      return <TableRowPlatforms entry={entry} />;
    case "rating": {
      const rating = formatLibraryRating(entry.rating, locale);
      // Five hollow stars on every unrated row read as a column of zeros.
      if (rating == null) {
        return (
          <span
            className="text-sm text-dimmed-1"
            aria-label={t("library.cover.noRating")}
          >
            —
          </span>
        );
      }
      return (
        <LibraryStars
          rating={entry.rating}
          size={12}
          label={
            rating != null ? t("library.cover.rating", { rating }) : undefined
          }
        />
      );
    }
    case "playtime":
      return (
        <span className="truncate text-sm text-nav-muted">
          {playtimeHours != null
            ? t("library.cover.hours", { hours: playtimeHours })
            : "—"}
        </span>
      );
    case "addedAt":
      return (
        <span className="truncate text-sm text-nav-muted">
          {formatLibraryDate(entry.createdAt, locale) ?? "—"}
        </span>
      );
    case "finishedAt":
      return (
        <span className="truncate text-sm text-nav-muted">
          {formatLibraryDate(entry.finishedAt, locale) ?? "—"}
        </span>
      );
    case "releaseDate":
      return (
        <span className="truncate text-sm text-nav-muted">
          {formatLibraryDate(entry.game.firstReleaseDate, locale) ?? "—"}
        </span>
      );
    case "collections":
      return (
        <span className="truncate text-sm text-nav-muted">
          {entry.collections.length > 0
            ? entry.collections.map((collection) => collection.name).join(", ")
            : "—"}
        </span>
      );
    case "visibility": {
      const Icon = VISIBILITY_ICONS[entry.visibility];
      const level = t(`library.actions.visibilityLevels.${entry.visibility}`);
      return (
        <span
          className="flex items-center justify-center text-dimmed-1"
          title={t("library.table.visibility", { level })}
          aria-label={t("library.table.visibility", { level })}
        >
          <Icon size={16} aria-hidden />
        </span>
      );
    }
    default:
      return null;
  }
}

/** One platform fits the cell legibly; the rest become a `+N` count. */
const MAX_VISIBLE_TABLE_PLATFORMS = 1;

/**
 * Figma W2 platforms cell: the platform glyph plus its abbreviation
 * ("PC", "PS5"), with a `+N` count when more platforms do not fit.
 */
function TableRowPlatforms({ entry }: { entry: CollectionEntryListItemDto }) {
  const platforms = entry.ownedPlatforms;
  if (platforms.length === 0) {
    return <span className="text-sm text-dimmed-1">—</span>;
  }

  const visible = platforms.slice(0, MAX_VISIBLE_TABLE_PLATFORMS);
  const overflow = platforms.length - visible.length;

  return (
    <span
      className="flex min-w-0 items-center gap-1.5 text-xs text-dimmed-1"
      title={platforms
        .map((platform) => platform.abbreviation || platform.name)
        .join(", ")}
      data-slot="library-table-platforms"
    >
      {visible.map((platform) => (
        <span key={platform.id} className="flex min-w-0 items-center gap-1">
          <PlatformIcon
            name={platform.name}
            abbreviation={platform.abbreviation}
            size={14}
          />
          <span className="truncate">
            {platform.abbreviation || platform.name}
          </span>
        </span>
      ))}
      {overflow > 0 ? (
        <span className="shrink-0 tabular-nums">+{overflow}</span>
      ) : null}
    </span>
  );
}

/** Ratings always print exactly one decimal in the active locale (5,0 / 5.0). */
function formatLibraryRating(
  rating: number | null | undefined,
  locale: string,
) {
  if (rating == null || rating <= 0) return undefined;
  // Same half-star rounding as the stars, so the label matches the glyphs.
  const rounded = Math.min(5, Math.max(0, Math.round(rating * 2) / 2));
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rounded);
}

function TableRowCover({ game }: { game: LibraryItem["game"] }) {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_SMALL_2X);
  return (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      onError={onError}
      className="h-[44px] w-[33px] rounded-[4px] object-cover"
    />
  );
}

function TableLoadingRows({
  columns,
  rows = 6,
  className,
}: {
  columns: LibraryTableColumn[];
  rows?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("flex w-full flex-col gap-1", className)}
      role="status"
      aria-hidden
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex min-h-[60px] items-center gap-2.5 rounded-md px-3"
        >
          <Skeleton
            height={16}
            width={16}
            radius={4}
            className="[&::after]:!bg-nav-raised"
          />
          <Skeleton
            height={44}
            width={33}
            radius={4}
            className="[&::after]:!bg-nav-raised"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Skeleton
              height={10}
              width="40%"
              radius={4}
              className="[&::after]:!bg-nav-raised"
            />
            <Skeleton
              height={8}
              width="28%"
              radius={4}
              className="[&::after]:!bg-nav-raised"
            />
          </div>
          {columns.map((column) => (
            <Skeleton
              key={column}
              height={10}
              width={72}
              radius={4}
              className="[&::after]:!bg-nav-raised"
            />
          ))}
        </div>
      ))}
    </div>
  );
}
