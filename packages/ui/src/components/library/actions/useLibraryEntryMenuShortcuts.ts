import { useHotkeys, type UseHotkeyDefinition } from "@tanstack/react-hotkeys";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state";
import { useLibraryOptional } from "#@/components/library/context/LibraryContext";
import { HOTKEYS, isTypingTarget } from "#@/util/hotkeys";
import type { LibraryEntryActions } from "./useLibraryEntryActions";

export type LibraryEntryMenuShortcut =
  | "collection"
  | "favorite"
  | "edit"
  | "status";

const ALL_SHORTCUTS: readonly LibraryEntryMenuShortcut[] = [
  "collection",
  "favorite",
  "edit",
  "status",
];

export interface UseLibraryEntryMenuShortcutsOptions {
  actions: LibraryEntryActions;
  /** The menu that prints the hints is open. */
  enabled: boolean;
  /** Closes the menu so the action's dialog is not left behind it. */
  closeMenu: () => void;
  /** Hints this menu prints; defaults to all of them. */
  shortcuts?: readonly LibraryEntryMenuShortcut[];
}

/**
 * Makes the `C`/`F`/`E`/`1`–`5` hints of a cover menu real while it is open.
 * Mantine portals the dropdown and moves focus into it, so the focused
 * cover/row never receives those keys. Only the open menu registers its
 * document hotkeys; closed menus pass an empty definition list, keeping
 * hundreds of mounted closed menus out of the manager. The portaled status
 * submenu is covered by the same registrations.
 *
 * Focused text fields are left alone through the enabled getter; a focused
 * menu owns typeahead, so `ignoreInputs` stays false.
 */
export function useLibraryEntryMenuShortcuts({
  actions,
  enabled,
  closeMenu,
  shortcuts = ALL_SHORTCUTS,
}: UseLibraryEntryMenuShortcutsOptions) {
  const library = useLibraryOptional();
  const isOutsideTextField = () => !isTypingTarget(document.activeElement);

  // Closed menus receive no definitions at all; large grids mount hundreds of
  // them, and even inactive registrations cost an adapter update per render.
  const definitions: UseHotkeyDefinition[] = !enabled
    ? []
    : [
        {
          hotkey: shortcuts.includes("collection")
            ? HOTKEYS.library.addToCollection
            : null,
          callback: () => {
            closeMenu();
            actions.openCollectionPicker();
          },
          options: { enabled: isOutsideTextField },
        },
        {
          hotkey: shortcuts.includes("edit")
            ? HOTKEYS.library.quickEdit
            : null,
          callback: () => {
            closeMenu();
            // The hint belongs to "Quick edit": inside the library it opens the
            // game panel, outside (standalone lists) the entry edit dialog.
            if (library != null) {
              library.openPanel(actions.entry);
              return;
            }
            actions.openEdit();
          },
          options: { enabled: isOutsideTextField },
        },
        {
          hotkey: shortcuts.includes("favorite")
            ? HOTKEYS.library.toggleFavorite
            : null,
          callback: () => {
            closeMenu();
            actions.toggleFavorite();
          },
          options: { enabled: isOutsideTextField },
        },
        ...LIBRARY_ENTRY_STATUSES.map((status, index) => ({
          hotkey: shortcuts.includes("status")
            ? (HOTKEYS.library.statuses[index] ?? null)
            : null,
          callback: () => {
            closeMenu();
            actions.setStatus(status as LibraryEntryStatus);
          },
          options: { enabled: isOutsideTextField },
        })),
      ];

  useHotkeys(definitions, {
    ignoreInputs: false,
    preventDefault: true,
    requireReset: true,
  });
}
