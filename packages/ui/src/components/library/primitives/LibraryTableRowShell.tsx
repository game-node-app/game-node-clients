import type {
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  PropsWithChildren,
} from "react";
import { cn } from "#@/util";

export interface LibraryTableRowShellProps extends PropsWithChildren {
  selected?: boolean;
  /** Forces the hover surface (controlled hover). */
  hovered?: boolean;
  /** Opens the row (panel or entry page). Ignored for clicks on controls. */
  onOpen?: () => void;
  /** Keyboard shortcuts of the focused row (owner entry actions). */
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  onContextMenu?: (event: MouseEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel?: (event: PointerEvent<HTMLElement>) => void;
  /** Accessible name of the row when it is clickable. */
  ariaLabel?: string;
  className?: string;
}

const INTERACTIVE_SELECTOR =
  "a,button,input,select,textarea,[role='checkbox'],[role='menuitem'],[role='button']";

function isInteractiveTarget(
  target: EventTarget | null,
  currentTarget: EventTarget | null,
) {
  if (!(target instanceof Element)) return false;
  const interactive = target.closest(INTERACTIVE_SELECTOR);
  // The row itself is the interactive surface; only nested controls block it.
  return interactive != null && interactive !== currentTarget;
}

/**
 * Figma "Library/Table row": the 60px shell shared by every table row.
 * The caller renders the cells (checkbox, cover, game, status, platforms,
 * rating, playtime, dates, visibility, actions) as children.
 */
export function LibraryTableRowShell({
  selected = false,
  hovered = false,
  onOpen,
  onKeyDown,
  onContextMenu,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ariaLabel,
  className,
  children,
}: LibraryTableRowShellProps) {
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (isInteractiveTarget(event.target, event.currentTarget)) return;
    onOpen?.();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    // Entry shortcuts also run from controls inside the row (e.g. the `⋯`
    // trigger that keeps focus when its menu closes).
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    // Enter/Space only open the row when the row itself has focus, so they
    // keep activating nested controls (checkbox, menu trigger, links).
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen?.();
    }
  };

  return (
    <div
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? ariaLabel : undefined}
      onClick={onOpen ? handleClick : undefined}
      onKeyDown={onOpen || onKeyDown ? handleKeyDown : undefined}
      onContextMenu={onContextMenu}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
      onPointerCancel={onPointerCancel}
      className={cn(
        "flex min-h-[60px] w-full items-center gap-2.5 rounded-md px-3 transition-colors",
        selected
          ? "bg-nav-accent-subtle"
          : hovered
            ? "bg-nav-raised"
            : "hover:bg-nav-raised",
        onOpen &&
          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
        className,
      )}
      data-slot="library-table-row"
      data-selected={selected || undefined}
      data-hovered={hovered || undefined}
    >
      {children}
    </div>
  );
}
