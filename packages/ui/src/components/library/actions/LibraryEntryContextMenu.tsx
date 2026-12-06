import { useEffect, useState } from "react";
import { Menu } from "@mantine/core";
import type { LibraryItem } from "#@/components/library/hooks/useLibraryItems";
import { LibraryEntryActionDialogs } from "./LibraryEntryActionDialogs";
import { LibraryEntryMenuItems } from "./LibraryEntryMenuItems";
import { LibraryEntryShortcutHost } from "./LibraryEntryShortcutHost";
import { useLibraryEntryActions } from "./useLibraryEntryActions";
import { useLibraryEntryMenuShortcuts } from "./useLibraryEntryMenuShortcuts";

export interface LibraryEntryContextMenuProps {
  item: LibraryItem | null;
  /** Pointer position; `null` means closed. */
  position: { x: number; y: number } | null;
  onClose: () => void;
}

/**
 * The cover menu opened at the pointer position by a right click on a cover
 * or a table row. Renders the same items as `LibraryEntryActionsMenu` (Figma
 * "Menu da capa") plus the dialogs those items open.
 *
 * It also hosts the keyboard-shortcut dialogs (`C`/`E`) so a focused cover has
 * a place to open them even when its own menu is closed; the shortcut event is
 * handled by exactly one host.
 *
 * The last opened entry is retained after the menu closes, so a dialog opened
 * from the menu (edit, cover, remove, collection) survives the parent clearing
 * the menu state.
 */
export function LibraryEntryContextMenu({
  item,
  position,
  onClose,
}: LibraryEntryContextMenuProps) {
  const [retainedItem, setRetainedItem] = useState<LibraryItem | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the dialog must outlive the closed menu
    if (item != null) setRetainedItem(item);
  }, [item]);

  const activeItem = item ?? retainedItem;

  return (
    <>
      <LibraryEntryShortcutHost />
      {activeItem != null ? (
        <LibraryEntryContextMenuBody
          key={activeItem.entry.id}
          item={activeItem}
          position={position}
          onClose={onClose}
        />
      ) : null}
    </>
  );
}

interface LibraryEntryContextMenuBodyProps {
  item: LibraryItem;
  position: { x: number; y: number } | null;
  onClose: () => void;
}

function LibraryEntryContextMenuBody({
  item,
  position,
  onClose,
}: LibraryEntryContextMenuBodyProps) {
  const actions = useLibraryEntryActions(item.entry);

  useLibraryEntryMenuShortcuts({
    actions,
    enabled: position != null && actions.isOwner,
    closeMenu: onClose,
  });

  if (!actions.isOwner) return null;

  return (
    <>
      {position != null ? (
        <Menu
          opened
          onChange={(opened) => {
            if (!opened) onClose();
          }}
          position="bottom-start"
          offset={0}
          width={260}
          radius="lg"
          shadow="lg"
          withinPortal
          classNames={{
            dropdown: "border border-line-strong bg-nav-raised p-1.5",
            item: "rounded-lg",
            divider: "border-nav-border",
          }}
        >
          <Menu.Target>
            <span
              aria-hidden
              style={{
                position: "fixed",
                left: position.x,
                top: position.y,
                width: 1,
                height: 1,
                pointerEvents: "none",
              }}
            />
          </Menu.Target>
          <Menu.Dropdown data-slot="library-entry-context-menu">
            <LibraryEntryMenuItems entry={item.entry} actions={actions} />
          </Menu.Dropdown>
        </Menu>
      ) : null}

      <LibraryEntryActionDialogs entry={item.entry} actions={actions} />
    </>
  );
}
