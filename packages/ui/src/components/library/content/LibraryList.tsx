import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Skeleton } from "@mantine/core";
import { IconDotsVertical, IconStarFilled } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { useLibraryEntryNavigation } from "#@/components/library/hooks/useLibraryEntryNavigation";
import {
  useLibraryItems,
  type LibraryItem,
} from "#@/components/library/hooks/useLibraryItems";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { LibraryCheckbox } from "#@/components/library/primitives/LibraryCheckbox";
import { LibraryEndOfList } from "#@/components/library/primitives/LibraryEndOfList";
import { LibraryErrorState } from "#@/components/library/primitives/LibraryErrorState";
import { LibraryNoResultsState } from "#@/components/library/primitives/LibraryNoResultsState";
import { LibraryStars } from "#@/components/library/primitives/LibraryStars";
import { LibraryTableRowShell } from "#@/components/library/primitives/LibraryTableRowShell";
import { LibraryQuickActionsSheet } from "#@/components/library/actions/LibraryQuickActionsSheet";
import { useLibraryEntryShortcuts } from "#@/components/library/actions/useLibraryEntryShortcuts";
import { hasActiveLibraryFilters } from "#@/components/library/state";
import { cn } from "#@/util";
import {
  formatLibraryMonthYear,
  getLibraryPlaytimeHours,
} from "#@/components/library/util/formatLibraryEntry";

const LONG_PRESS_MS = 500;

export interface LibraryListProps {
  className?: string;
  /** Embeds a fixed list (grouped sections) instead of reading the listing. */
  items?: LibraryItem[];
  /** Total entries of the embedded list (grouped sections), for the entry page. */
  totalCount?: number;
}

/**
 * Mobile list layout (design.md §1 content/, Figma M5): compact rows with the
 * cover, title, favorite mark, the platform · playtime · date line and the
 * rating, plus the quick-actions sheet on long press or on the ⋮ button.
 */
export function LibraryList({
  className,
  items,
  totalCount,
}: LibraryListProps) {
  const {
    ownerId,
    collectionId,
    query,
    isOwner,
    selectionMode,
    isEntrySelected,
    toggleSelectedEntry,
    resetFilters,
  } = useLibrary();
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

  const [quickEntry, setQuickEntry] = useState<LibraryItem | null>(null);

  const { hasNextPage, isFetchingNextPage, fetchNextPage, totalItems } =
    entriesQuery;
  const loadedIds = entries.map((entry) => entry.id);

  const handleOpen = (entry: LibraryItem["entry"]) => {
    if (selectionMode) {
      toggleSelectedEntry(entry.id);
      return;
    }
    // One click, one destination (Figma §05 W7′): the row always opens the
    // entry page; Quick edit is the explicit long-press/⋮/`E`/Space action.
    navigateToEntry(entry, {
      entryIds: loadedIds,
      totalCount: embedded ? (totalCount ?? entries.length) : totalItems,
    });
  };

  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (embedded) return;
    const node = listRef.current;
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

  if (!embedded && entriesQuery.isLoading && entries.length === 0) {
    return <ListLoadingRows className={className} />;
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
    return null;
  }

  return (
    <div
      className={cn("flex w-full flex-col", className)}
      data-slot="library-list"
    >
      <div className="flex w-full flex-col">
        {resolvedItems.map((item) => (
          <LibraryListRow
            key={item.entry.id}
            item={item}
            owner={isOwner}
            selected={isEntrySelected(item.entry.id)}
            selectionMode={selectionMode}
            onToggleSelected={() => toggleSelectedEntry(item.entry.id)}
            onOpen={() => handleOpen(item.entry)}
            onLongPress={isOwner ? () => setQuickEntry(item) : undefined}
          />
        ))}
      </div>

      {!embedded && entriesQuery.hasNextPage ? (
        <div ref={listRef} aria-hidden className="h-px w-full" />
      ) : null}

      {!embedded ? (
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
      ) : null}

      {isOwner ? (
        <LibraryQuickActionsSheet
          entry={quickEntry?.entry ?? null}
          opened={quickEntry != null}
          onClose={() => setQuickEntry(null)}
        />
      ) : null}
    </div>
  );
}

interface LibraryListRowProps {
  item: LibraryItem;
  owner: boolean;
  selected: boolean;
  selectionMode: boolean;
  onToggleSelected: () => void;
  onOpen: () => void;
  onLongPress?: () => void;
}

function LibraryListRow({
  item,
  owner,
  selected,
  selectionMode,
  onToggleSelected,
  onOpen,
  onLongPress,
}: LibraryListRowProps) {
  const { t, i18n } = useTranslation();
  const { entry } = item;
  const shortcuts = useLibraryEntryShortcuts(item);
  const locale = i18n.resolvedLanguage ?? "en";
  const title = item.game?.name ?? entry.game.name;
  const hours = getLibraryPlaytimeHours(entry.playtimeSeconds);
  const platform = entry.ownedPlatforms[0]?.abbreviation;
  const eventDate =
    entry.status === "finished" && entry.finishedAt
      ? t("library.mobile.listFinishedOn", {
          date: formatLibraryMonthYear(entry.finishedAt, locale) ?? "",
        })
      : t("library.mobile.listAddedOn", {
          date: formatLibraryMonthYear(entry.createdAt, locale) ?? "",
        });
  const playtime =
    hours != null ? t("library.cover.hours", { hours }) : undefined;
  const rating = formatLibraryRating(entry.rating, locale);
  const meta = platform
    ? playtime != null
      ? t("library.mobile.listMeta", {
          platform,
          playtime,
          event: eventDate,
        })
      : `${platform} · ${eventDate}`
    : playtime != null
      ? `${playtime} · ${eventDate}`
      : eventDate;

  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggered = useRef(false);

  const clearPressTimer = () => {
    if (pressTimer.current != null) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  useEffect(
    () => () => {
      if (pressTimer.current != null) {
        clearTimeout(pressTimer.current);
      }
    },
    [],
  );

  const handlePointerDown = (_event: PointerEvent<HTMLElement>) => {
    if (!onLongPress && !selectionMode) return;
    clearPressTimer();
    longPressTriggered.current = false;
    pressTimer.current = setTimeout(() => {
      longPressTriggered.current = true;
      if (selectionMode) {
        onToggleSelected();
      } else {
        onLongPress?.();
      }
    }, LONG_PRESS_MS);
  };

  const handleOpen = () => {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }
    onOpen();
  };

  return (
    <LibraryTableRowShell
      selected={selected}
      onOpen={handleOpen}
      onKeyDown={owner ? shortcuts.onKeyDown : undefined}
      onPointerDown={handlePointerDown}
      onPointerUp={clearPressTimer}
      onPointerLeave={clearPressTimer}
      onPointerCancel={clearPressTimer}
      ariaLabel={title}
      className="min-h-0 gap-3 px-0 py-1.5"
    >
      {owner && selectionMode ? (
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
      ) : null}

      <span className="h-[58px] w-[44px] shrink-0 overflow-hidden rounded-[6px]">
        <ListRowCover item={item} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium text-nav-text">
            {title}
          </span>
          {entry.isFavorite ? (
            <IconStarFilled
              size={12}
              className="shrink-0 text-brand"
              aria-label={t("library.cover.favorite")}
            />
          ) : null}
        </span>
        <span className="truncate text-xs text-nav-muted">{meta}</span>
        <LibraryStars
          rating={entry.rating}
          size={10}
          label={
            rating != null ? t("library.cover.rating", { rating }) : undefined
          }
        />
      </span>

      {owner ? (
        <button
          type="button"
          aria-label={t("library.cover.more")}
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-dimmed-1 transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          onClick={(event) => {
            event.stopPropagation();
            onLongPress?.();
          }}
        >
          <IconDotsVertical size={18} aria-hidden />
        </button>
      ) : null}
    </LibraryTableRowShell>
  );
}

function ListRowCover({ item }: { item: LibraryItem }) {
  const { src, onError } = useGameCoverImage(
    item.game,
    ImageSize.COVER_SMALL_2X,
  );
  return (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      onError={onError}
      className="size-full object-cover"
    />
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

function ListLoadingRows({ className }: { className?: string }) {
  return (
    <div
      className={cn("flex w-full flex-col gap-3", className)}
      role="status"
      aria-hidden
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 py-1.5">
          <Skeleton
            height={58}
            width={44}
            radius={6}
            className="[&::after]:!bg-nav-raised"
          />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton
              height={10}
              width="45%"
              radius={4}
              className="[&::after]:!bg-nav-raised"
            />
            <Skeleton
              height={8}
              width="65%"
              radius={4}
              className="[&::after]:!bg-nav-raised"
            />
            <Skeleton
              height={8}
              width="30%"
              radius={4}
              className="[&::after]:!bg-nav-raised"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
