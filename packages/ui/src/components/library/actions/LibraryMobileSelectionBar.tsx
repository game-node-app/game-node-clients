import { useState, type ComponentType } from "react";
import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconBookmarkPlus,
  IconCircleCheck,
  IconEye,
  IconStarFilled,
  IconTrash,
  type IconProps,
} from "@tabler/icons-react";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { Modal, cn } from "#@/util";
import { LibraryAddToCollectionPicker } from "./LibraryAddToCollectionPicker";
import { getLibrarySelectionCount } from "./librarySelectionBulk";
import { LibraryRemoveEntriesModal } from "./LibraryRemoveEntriesModal";
import { LibraryStatusMenuItems } from "./LibraryStatusMenuItems";
import { LibraryVisibilityMenuItems } from "./LibraryVisibilityMenuItems";
import { useLibraryMatchingTotal } from "./useLibraryMatchingTotal";
import { useLibrarySelectionActions } from "./useLibrarySelectionActions";
import { useLibrarySelectionBodyClass } from "./useLibrarySelectionBodyClass";
import { useLibrarySelectionEntries } from "./useLibrarySelectionEntries";

export interface LibraryMobileSelectionBarProps {
  className?: string;
  /** Server total matching the current filters, for "Selecionar todos". */
  matchingTotal?: number;
}

interface SelectionActionProps {
  icon: ComponentType<IconProps>;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

function SelectionAction({
  icon: Icon,
  label,
  onClick,
  danger = false,
}: SelectionActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 transition-colors hover:bg-nav-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
        danger ? "text-status-danger-text" : "text-nav-muted",
      )}
      data-slot="library-mobile-selection-action"
    >
      <Icon size={20} aria-hidden />
      <span
        className={cn(
          "whitespace-nowrap text-[10px] font-semibold leading-none",
          danger ? "text-status-danger-text" : "text-nav-muted",
        )}
      >
        {label}
      </span>
    </button>
  );
}

/**
 * Mobile bottom bulk-action bar (Figma M4): replaces the app tab bar during
 * selection with Status, Coleção, Favoritar, Visibilidade and Remover. Uses
 * the same bulk bodies as the desktop bar (ids or the current filters) and
 * applies the body class that hides the Ionic tab bar.
 */
export function LibraryMobileSelectionBar({
  className,
  matchingTotal,
}: LibraryMobileSelectionBarProps) {
  const { t } = useTranslation();
  const { isOwner, selection, selectionMode } = useLibrary();
  const total = useLibraryMatchingTotal(matchingTotal, selectionMode);
  const actions = useLibrarySelectionActions();
  const entries = useLibrarySelectionEntries(selection.entryIds);
  const [collectionOpened, setCollectionOpened] = useState(false);
  const [removeOpened, setRemoveOpened] = useState(false);
  useLibrarySelectionBodyClass(selectionMode);

  if (!isOwner || !selectionMode) return null;

  const count = getLibrarySelectionCount(selection, total);

  const statusMenu = (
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
        <div className="flex flex-1">
          <SelectionAction
            icon={IconCircleCheck}
            label={t("library.mobile.bulkStatus")}
            onClick={() => undefined}
          />
        </div>
      </Menu.Target>
      <Menu.Dropdown>
        <LibraryStatusMenuItems
          onSelect={actions.changeStatus}
          showShortcuts={false}
          disabled={actions.isPending}
        />
      </Menu.Dropdown>
    </Menu>
  );

  const visibilityMenu = (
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
        <div className="flex flex-1">
          <SelectionAction
            icon={IconEye}
            label={t("library.bulk.visibility")}
            onClick={() => undefined}
          />
        </div>
      </Menu.Target>
      <Menu.Dropdown>
        <LibraryVisibilityMenuItems
          onSelect={actions.changeVisibility}
          disabled={actions.isPending}
        />
      </Menu.Dropdown>
    </Menu>
  );

  return (
    <>
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex w-full border-t border-line-strong bg-nav-raised px-2 pb-[max(20px,env(safe-area-inset-bottom))] pt-2",
          className,
        )}
        role="toolbar"
        aria-label={t("library.bulk.selected", { count })}
        data-slot="library-mobile-selection-bar"
      >
        {statusMenu}
        <SelectionAction
          icon={IconBookmarkPlus}
          label={t("library.mobile.bulkCollection")}
          onClick={() => setCollectionOpened(true)}
        />
        <SelectionAction
          icon={IconStarFilled}
          label={t("library.bulk.favorite")}
          onClick={actions.favorite}
        />
        {visibilityMenu}
        <SelectionAction
          icon={IconTrash}
          label={t("library.bulk.remove")}
          onClick={() => setRemoveOpened(true)}
          danger
        />
      </div>
      <Modal
        opened={collectionOpened}
        onClose={() => setCollectionOpened(false)}
        title={t("library.bulk.addToCollection")}
        centered
        size="sm"
      >
        <LibraryAddToCollectionPicker
          entryIds={selection.entryIds}
          entries={entries}
          filters={selection.allMatching ? actions.target.filters : undefined}
          totalCount={count}
          onClose={() => setCollectionOpened(false)}
          className="border-0 bg-transparent p-0 shadow-none"
        />
      </Modal>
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
