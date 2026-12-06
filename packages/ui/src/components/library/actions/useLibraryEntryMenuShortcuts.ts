import { useEffect } from "react";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state";
import { useLibraryOptional } from "#@/components/library/context/LibraryContext";
import type { LibraryEntryActions } from "./useLibraryEntryActions";

/** Elements where a bare letter must type instead of firing a shortcut. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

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
 * cover/row never receives those keys. Only one menu is open at a time, so a
 * document listener scoped to the open menu is enough; the portaled status
 * submenu is covered by the same listener.
 *
 * Keys are ignored while typing and with Ctrl/Cmd/Alt held, matching
 * `useLibraryEntryShortcuts`.
 */
export function useLibraryEntryMenuShortcuts({
  actions,
  enabled,
  closeMenu,
  shortcuts = ALL_SHORTCUTS,
}: UseLibraryEntryMenuShortcutsOptions) {
  const library = useLibraryOptional();

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      const key = event.key.toLowerCase();

      if (key === "c" && shortcuts.includes("collection")) {
        event.preventDefault();
        closeMenu();
        actions.openCollectionPicker();
        return;
      }

      if (key === "e" && shortcuts.includes("edit")) {
        event.preventDefault();
        closeMenu();
        // The hint belongs to "Quick edit": inside the library it opens the
        // game panel, outside (standalone lists) the entry edit dialog.
        if (library != null) {
          library.openPanel(actions.entry);
          return;
        }
        actions.openEdit();
        return;
      }

      if (key === "f" && shortcuts.includes("favorite")) {
        event.preventDefault();
        closeMenu();
        actions.toggleFavorite();
        return;
      }

      const statusIndex = Number(key) - 1;
      const status: LibraryEntryStatus | undefined =
        shortcuts.includes("status") && /^[1-5]$/.test(key)
          ? LIBRARY_ENTRY_STATUSES[statusIndex]
          : undefined;

      if (status != null) {
        event.preventDefault();
        closeMenu();
        actions.setStatus(status);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [actions, closeMenu, enabled, library, shortcuts]);
}
