import { useCallback, type KeyboardEvent } from "react";
import type { LibraryItem } from "#@/components/library/hooks/useLibraryItems";
import { useLibraryOptional } from "#@/components/library/context/LibraryContext";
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
 * Space only opens the Quick edit panel from the cover/row surface itself.
 * A real control inside the cover (checkbox, quick action, `⋯` menu trigger)
 * keeps its native Space behaviour, so the key still activates that control.
 */
function isCoverSpaceTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;

  const control = target.closest(
    'button, a, input, select, textarea, [role="button"], [role="checkbox"], [role="menuitem"], [role="menu"]',
  );
  if (control == null) return true;
  // The row/card itself carries `role="button"`; Space there means Quick edit.
  return COVER_TARGET_SLOTS.has(control.getAttribute("data-slot") ?? "");
}

/**
 * Keyboard shortcuts of a focused cover/row (owner only): `C` add to
 * collection, `F` toggle favorite, `E` or Space open the Quick edit panel and
 * `1`–`5` set the status.
 *
 * Returns an `onKeyDown` handler to spread on the focusable cover/row. Space
 * is intercepted before the browser activates the cover button or scrolls the
 * page, so it opens Quick edit instead of navigating: a plain click keeps its
 * single destination (the entry page), while `E`/Space are the explicit edit
 * gesture (Figma §05 W9′ notes).
 *
 * `C` and the fallback for `E` need a dialog, which a hook cannot render, so
 * outside a `LibraryProvider` they broadcast a `gn-library:entry-shortcut`
 * event handled by `LibraryEntryShortcutHost`. Letter shortcuts never fire
 * while typing in an input, textarea, select or contenteditable, nor with
 * Ctrl/Cmd/Alt held.
 */
export function useLibraryEntryShortcuts(item: LibraryItem): {
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
} {
  const viewerId = useUserId();
  const library = useLibraryOptional();
  const actions = useLibraryEntryActions(item.entry);
  const isOwner = viewerId != null && viewerId === item.entry.libraryUserId;

  const openQuickEdit = useCallback(() => {
    if (library != null) {
      library.openPanel(item.entry);
      return;
    }
    // Outside the library screen (standalone lists) there is no panel to
    // open: fall back to the entry edit dialog.
    dispatchLibraryEntryShortcut({ item, action: "edit" });
  }, [item, library]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!isOwner || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypingTarget(event.target) || !isCoverTarget(event)) return;

    const key = event.key.toLowerCase();

    if (key === " " || key === "spacebar") {
      if (!isCoverSpaceTarget(event.target)) return;
      event.preventDefault();
      openQuickEdit();
      return;
    }

    if (key === "c") {
      event.preventDefault();
      dispatchLibraryEntryShortcut({ item, action: "collection" });
      return;
    }

    if (key === "e") {
      event.preventDefault();
      openQuickEdit();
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
