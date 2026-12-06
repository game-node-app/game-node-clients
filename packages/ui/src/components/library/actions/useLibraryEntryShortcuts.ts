import type { KeyboardEvent } from "react";
import type { LibraryItem } from "#@/components/library/hooks/useLibraryItems";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { dispatchLibraryEntryShortcut } from "./LibraryEntryShortcutHost";
import { useLibraryEntryActions } from "./useLibraryEntryActions";

/** Elements where a bare letter must type instead of firing a shortcut. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** Focus is on the cover itself or any control inside it (the cover button,
 * the row or the `⋯` trigger that takes focus when its menu closes). */
const COVER_TARGET_SLOTS = new Set([
  "library-cover-open",
  "library-cover-card",
  "library-table-row",
]);

function isCoverTarget(event: KeyboardEvent<HTMLElement>): boolean {
  const target = event.target;
  if (target === event.currentTarget) return true;
  if (target instanceof Node && event.currentTarget.contains(target)) {
    return true;
  }
  return (
    target instanceof HTMLElement &&
    target.dataset.slot != null &&
    COVER_TARGET_SLOTS.has(target.dataset.slot)
  );
}

/**
 * Keyboard shortcuts of a focused cover/row (owner only): `C` add to
 * collection, `F` toggle favorite, `E` edit entry and `1`–`5` set the status.
 * Returns an `onKeyDown` handler to spread on the focusable cover/row.
 *
 * `C` and `E` need a dialog, which a hook cannot render, so they broadcast a
 * `gn-library:entry-shortcut` event handled by `LibraryEntryShortcutHost`.
 * Letter shortcuts never fire while typing in an input, textarea, select or
 * contenteditable, nor with Ctrl/Cmd/Alt held.
 */
export function useLibraryEntryShortcuts(item: LibraryItem): {
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
} {
  const viewerId = useUserId();
  const actions = useLibraryEntryActions(item.entry);
  const isOwner = viewerId != null && viewerId === item.entry.libraryUserId;

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!isOwner || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypingTarget(event.target) || !isCoverTarget(event)) return;

    const key = event.key.toLowerCase();

    if (key === "c") {
      event.preventDefault();
      dispatchLibraryEntryShortcut({ item, action: "collection" });
      return;
    }

    if (key === "e") {
      event.preventDefault();
      dispatchLibraryEntryShortcut({ item, action: "edit" });
      return;
    }

    if (key === "f") {
      event.preventDefault();
      actions.toggleFavorite();
      return;
    }

    const statusIndex = Number(key) - 1;
    const status: LibraryEntryStatus | undefined =
      Number.isInteger(statusIndex) && key.length === 1
        ? LIBRARY_ENTRY_STATUSES[statusIndex]
        : undefined;

    if (status != null) {
      event.preventDefault();
      actions.setStatus(status);
    }
  };

  return { onKeyDown };
}
