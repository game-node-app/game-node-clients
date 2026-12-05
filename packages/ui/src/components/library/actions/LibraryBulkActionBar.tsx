import { useState } from "react";
import { Menu, Popover } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconBookmarkPlus,
  IconChevronDown,
  IconCircleCheck,
  IconEye,
  IconStarFilled,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { cn } from "#@/util";
import { LibraryAddToCollectionPicker } from "./LibraryAddToCollectionPicker";
import { LibraryEntryShortcutHost } from "./LibraryEntryShortcutHost";
import { getLibrarySelectionCount } from "./librarySelectionBulk";
import { LibraryRemoveEntriesModal } from "./LibraryRemoveEntriesModal";
import { LibraryStatusMenuItems } from "./LibraryStatusMenuItems";
import { LibraryVisibilityMenuItems } from "./LibraryVisibilityMenuItems";
import { useLibraryMatchingTotal } from "./useLibraryMatchingTotal";
import { useLibrarySelectionActions } from "./useLibrarySelectionActions";
import { useLibrarySelectionEntries } from "./useLibrarySelectionEntries";

export interface LibraryBulkActionBarProps {
  className?: string;
  /** Server total matching the current filters, for "Selecionar todos os N". */
  matchingTotal?: number;
}

const actionButtonClassName =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm text-nav-text transition-colors hover:bg-nav-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Floating bulk-action bar of the desktop library (Figma W2), rendered as the
 * last child of the content column: selection count,
 * "Selecionar todos os N" (bulk by filters), status, collection, favorite,
 * visibility, remove with confirmation and close.
 *
 * Reads the shared `useLibrary()` selection; renders nothing while selection
 * mode is off or for a visitor.
 */
export function LibraryBulkActionBar({
  className,
  matchingTotal,
}: LibraryBulkActionBarProps) {
  const { t } = useTranslation();
  const {
    isOwner,
    selection,
    selectionMode,
    setSelectionMode,
    selectAllMatching,
  } = useLibrary();
  const matchingCount = useLibraryMatchingTotal(matchingTotal, selectionMode);
  const entries = useLibrarySelectionEntries(selection.entryIds);
  const actions = useLibrarySelectionActions();
  const [collectionOpened, setCollectionOpened] = useState(false);
  const [removeOpened, setRemoveOpened] = useState(false);

  if (!isOwner || !selectionMode) {
    // Keeps one shortcut (C/E) host mounted on desktop even while no selection
    // exists; the grid also renders one inside its context menu.
    return <LibraryEntryShortcutHost />;
  }

  const count = getLibrarySelectionCount(selection, matchingCount);
  const canSelectAll =
    !selection.allMatching &&
    matchingCount != null &&
    matchingCount > selection.entryIds.length;

  return (
    <>
      {/* Sticky at the end of the content column: it stays centred on the
          grid it acts on instead of the viewport, so the app dock and the
          game panel never cover it. */}
      <div
        className={cn(
          "pointer-events-none sticky bottom-6 z-40 flex w-full justify-center",
          className,
        )}
      >
        <div
          role="toolbar"
          aria-label={t("library.bulk.selected", { count })}
          className="pointer-events-auto flex max-w-full animate-gn-fade-up items-center gap-2 overflow-x-auto rounded-2xl border border-line-strong bg-nav-raised py-2 pl-4 pr-2 shadow-2xl motion-reduce:animate-none"
          data-slot="library-bulk-action-bar"
        >
          <span className="flex shrink-0 items-center gap-2">
            <span
              className="flex size-[22px] items-center justify-center rounded-full bg-brand text-xs font-bold tabular-nums text-brand-filled-text"
              aria-hidden
            >
              {count}
            </span>
            <span className="text-sm font-medium text-nav-text">
              {t("library.bulk.selectedLabel")}
            </span>
          </span>

          {canSelectAll ? (
            <button
              type="button"
              onClick={selectAllMatching}
              className="shrink-0 text-xs font-semibold text-brand hover:underline"
              data-slot="library-bulk-select-all"
            >
              {t("library.bulk.selectAll", { count: matchingCount })}
            </button>
          ) : selection.allMatching ? (
            <span className="shrink-0 text-xs font-semibold text-brand">
              {t("library.bulk.allSelected", { count })}
            </span>
          ) : null}

          <span className="h-6 w-px shrink-0 bg-line-strong" aria-hidden />

          <Menu
            position="top"
            width={210}
            radius="lg"
            withinPortal
            classNames={{
              dropdown: "border border-line-strong bg-nav-raised p-1.5",
              item: "rounded-lg",
            }}
          >
            <Menu.Target>
              <button
                type="button"
                className={actionButtonClassName}
                disabled={actions.isPending}
                data-slot="library-bulk-status"
              >
                <IconCircleCheck size={16} aria-hidden />
                {t("library.bulk.changeStatus")}
                <IconChevronDown size={14} aria-hidden />
              </button>
            </Menu.Target>
            <Menu.Dropdown>
              <LibraryStatusMenuItems
                onSelect={actions.changeStatus}
                showShortcuts={false}
                disabled={actions.isPending}
              />
            </Menu.Dropdown>
          </Menu>

          <Popover
            opened={collectionOpened}
            onChange={setCollectionOpened}
            position="top"
            width={300}
            radius="lg"
            withinPortal
            classNames={{
              dropdown: "border border-line-strong bg-nav-raised p-0",
            }}
          >
            <Popover.Target>
              <button
                type="button"
                className={actionButtonClassName}
                onClick={() => setCollectionOpened((open) => !open)}
                disabled={actions.isPending}
                data-slot="library-bulk-collection"
              >
                <IconBookmarkPlus size={16} aria-hidden />
                {t("library.bulk.addToCollection")}
              </button>
            </Popover.Target>
            <Popover.Dropdown>
              <LibraryAddToCollectionPicker
                entryIds={selection.entryIds}
                entries={entries}
                filters={
                  selection.allMatching ? actions.target.filters : undefined
                }
                totalCount={count}
                onClose={() => setCollectionOpened(false)}
                className="border-0 bg-transparent p-0 shadow-none"
              />
            </Popover.Dropdown>
          </Popover>

          <button
            type="button"
            className={actionButtonClassName}
            onClick={actions.favorite}
            disabled={actions.isPending}
            data-slot="library-bulk-favorite"
          >
            <IconStarFilled size={16} aria-hidden />
            {t("library.bulk.favorite")}
          </button>

          <Menu
            position="top"
            width={210}
            radius="lg"
            withinPortal
            classNames={{
              dropdown: "border border-line-strong bg-nav-raised p-1.5",
              item: "rounded-lg",
            }}
          >
            <Menu.Target>
              <button
                type="button"
                className={actionButtonClassName}
                disabled={actions.isPending}
                data-slot="library-bulk-visibility"
              >
                <IconEye size={16} aria-hidden />
                {t("library.bulk.visibility")}
                <IconChevronDown size={14} aria-hidden />
              </button>
            </Menu.Target>
            <Menu.Dropdown>
              <LibraryVisibilityMenuItems
                onSelect={actions.changeVisibility}
                disabled={actions.isPending}
              />
            </Menu.Dropdown>
          </Menu>

          <button
            type="button"
            className={cn(actionButtonClassName, "text-status-danger-text")}
            onClick={() => setRemoveOpened(true)}
            disabled={actions.isPending}
            data-slot="library-bulk-remove"
          >
            <IconTrash size={16} aria-hidden />
            {t("library.bulk.remove")}
          </button>

          <span className="h-6 w-px shrink-0 bg-line-strong" aria-hidden />

          <button
            type="button"
            aria-label={t("library.bulk.close")}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-nav-muted transition-colors hover:bg-nav-surface hover:text-nav-text"
            onClick={() => setSelectionMode(false)}
            data-slot="library-bulk-close"
          >
            <IconX size={16} aria-hidden />
          </button>
        </div>
      </div>

      <LibraryRemoveEntriesModal
        entryIds={selection.entryIds}
        filters={selection.allMatching ? actions.target.filters : undefined}
        count={count}
        opened={removeOpened}
        onClose={() => setRemoveOpened(false)}
      />
    </>
  );
}
