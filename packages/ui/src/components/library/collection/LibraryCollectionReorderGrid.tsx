import { useMemo, type CSSProperties, type KeyboardEvent } from "react";
import {
  closestCenter,
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  IconBrandSteam,
  IconBrandXbox,
  IconDeviceDesktop,
  IconDeviceGamepad2,
  IconDeviceNintendo,
  type IconProps,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import type { TGameOrSearchGame } from "#@/components/game/util/types";
import { useOnTouchDevice } from "#@/components/general/hooks/useOnTouchDevice";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryItems } from "#@/components/library/hooks/useLibraryItems";
import { LibraryCoverCard } from "#@/components/library/primitives/LibraryCoverCard";
import { LibraryEmptyState } from "#@/components/library/primitives/LibraryEmptyState";
import { LibraryErrorState } from "#@/components/library/primitives/LibraryErrorState";
import { LibraryLoadingState } from "#@/components/library/primitives/LibraryLoadingState";
import type { LibraryEntryStatus } from "#@/components/library/state/libraryQuery";
import type { LibraryCoverSize } from "#@/components/library/state/presets";
import { cn } from "#@/util";
import {
  LibraryCollectionReorderProvider,
  useCollectionReorder,
  useOptionalCollectionReorder,
} from "./LibraryCollectionReorderProvider";
import { LibraryReorderBanner } from "./LibraryReorderBanner";

const COVER_MIN_WIDTH: Record<LibraryCoverSize, number> = {
  s: 140,
  m: 180,
  l: 220,
  xl: 280,
};

function PlatformIcon({
  platform,
  ...props
}: { platform?: { abbreviation?: string; name?: string } } & IconProps) {
  const value =
    `${platform?.abbreviation ?? ""} ${platform?.name ?? ""}`.toLowerCase();
  if (value.includes("playstation")) return <IconDeviceGamepad2 {...props} />;
  if (value.includes("xbox")) return <IconBrandXbox {...props} />;
  if (value.includes("steam") || value.includes("pc")) {
    return <IconBrandSteam {...props} />;
  }
  if (value.includes("switch") || value.includes("nintendo")) {
    return <IconDeviceNintendo {...props} />;
  }
  return <IconDeviceDesktop {...props} />;
}

interface ReorderItemProps {
  entry: CollectionEntryListItemDto;
  game: TGameOrSearchGame | undefined;
  index: number;
  size: LibraryCoverSize;
  mobile: boolean;
  onMoveBy: (entryId: string, delta: -1 | 1) => void;
}

/**
 * One numbered cover of the reorder grid. The grip at the cover's bottom-right
 * marks the drag handle (pointer dragging works from anywhere on the card);
 * with the card focused, Alt + arrows moves it and keeps the focus.
 */
function ReorderItem({
  entry,
  game,
  index,
  size,
  mobile,
  onMoveBy,
}: ReorderItemProps) {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: entry.id });

  const displayGame = (game ?? entry.game) as unknown as TGameOrSearchGame;
  const title = entry.game?.name ?? game?.name ?? "";
  const platform = entry.ownedPlatforms?.[0];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!event.altKey) return;
    const delta =
      event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? 1
          : 0;
    if (delta === 0) return;

    event.preventDefault();
    event.stopPropagation();
    onMoveBy(entry.id, delta);
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      {...attributes}
      {...listeners}
      tabIndex={0}
      aria-label={`${t("library.reorder.position", { position: index + 1 })}: ${title}`}
      onKeyDown={handleKeyDown}
      data-slot="library-reorder-item"
      data-entry-id={entry.id}
      className={cn(
        "min-w-0 cursor-grab rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-nav-canvas",
        isDragging && "z-10 opacity-70 shadow-2xl",
      )}
    >
      <LibraryCoverCard
        game={displayGame}
        title={title}
        size={size}
        mobile={mobile}
        status={entry.status as LibraryEntryStatus}
        isFavorite={entry.isFavorite}
        rating={entry.rating}
        playtimeSeconds={entry.playtimeSeconds}
        platform={platform?.abbreviation || platform?.name}
        platformIcon={
          platform && !mobile ? (
            <PlatformIcon
              platform={platform}
              size={12}
              className="shrink-0 text-dimmed-1"
              aria-hidden
            />
          ) : undefined
        }
        showStatus={false}
        showFavorite={false}
        reorder
        orderNumber={index + 1}
        className="h-full"
      />
    </div>
  );
}

function ReorderGridBody({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { ownerId, breakpoint, displayPrefs } = useLibrary();
  const reorder = useCollectionReorder();
  const { items: entries, moveEntry, moveEntryBy } = reorder;
  const { items } = useLibraryItems(entries, ownerId);
  const gridPrefs = displayPrefs.grid;
  const isMobile = breakpoint === "mobile";
  const onTouchDevice = useOnTouchDevice();

  const sensors = useSensors(
    useSensor(onTouchDevice ? TouchSensor : PointerSensor, {
      activationConstraint: onTouchDevice
        ? { delay: 200, tolerance: 6 }
        : { distance: 8 },
    }),
  );

  const entryIds = useMemo(() => entries.map((entry) => entry.id), [entries]);

  const gridStyle: CSSProperties = isMobile
    ? {
        gridTemplateColumns: `repeat(${gridPrefs.mobileColumns}, minmax(0, 1fr))`,
      }
    : {
        gridTemplateColumns: `repeat(auto-fill, minmax(${COVER_MIN_WIDTH[gridPrefs.coverSize]}px, 1fr))`,
      };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over == null || active.id === over.id) return;
    const targetIndex = entries.findIndex((entry) => entry.id === over.id);
    if (targetIndex >= 0) moveEntry(String(active.id), targetIndex);
  };

  if (reorder.isLoading) {
    return (
      <LibraryLoadingState
        columns={isMobile ? gridPrefs.mobileColumns : 5}
        className={className}
      />
    );
  }

  if (reorder.isError) {
    return <LibraryErrorState onRetry={reorder.retry} className={className} />;
  }

  if (entries.length === 0) {
    return (
      <LibraryEmptyState
        title={t("library.collection.empty")}
        description={t("library.collection.emptyDescription")}
        className={className}
      />
    );
  }

  return (
    <div
      className={cn("flex w-full flex-col", className)}
      data-slot="library-reorder-grid-wrap"
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={entryIds} strategy={rectSortingStrategy}>
          <div
            className={cn(
              "grid w-full items-start",
              isMobile
                ? gridPrefs.density === "compact"
                  ? "gap-x-2 gap-y-3"
                  : "gap-x-[9px] gap-y-[14px]"
                : gridPrefs.density === "compact"
                  ? "gap-x-2.5 gap-y-4"
                  : "gap-x-3.5 gap-y-6",
            )}
            style={gridStyle}
            data-slot="library-reorder-grid"
          >
            {items.map((item, index) => (
              <ReorderItem
                key={item.entry.id}
                entry={item.entry}
                game={item.game as TGameOrSearchGame | undefined}
                index={index}
                size={isMobile ? "s" : gridPrefs.coverSize}
                mobile={isMobile}
                onMoveBy={moveEntryBy}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

export interface LibraryCollectionReorderGridProps {
  className?: string;
}

/**
 * W6 reorder grid: every entry of the collection in its custom order, numbered
 * and draggable, with Alt + arrows on the focused cover. Outside the desktop
 * shell (which owns the banner and the toolbar) it brings its own banner and
 * reorder state so the mobile layout can render just the content.
 */
export function LibraryCollectionReorderGrid({
  className,
}: LibraryCollectionReorderGridProps) {
  const reorder = useOptionalCollectionReorder();

  if (reorder != null) {
    return <ReorderGridBody className={className} />;
  }

  return (
    <LibraryCollectionReorderProvider>
      <div className="flex w-full flex-col gap-4">
        <LibraryReorderBanner />
        <ReorderGridBody className={className} />
      </div>
    </LibraryCollectionReorderProvider>
  );
}
