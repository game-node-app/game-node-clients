import type { ComponentType, ReactNode } from "react";
import type { IconProps } from "@tabler/icons-react";
import { cn, Link } from "#@/util";
import { LibraryCountBadge } from "./LibraryCountBadge";

export interface LibraryRailItemProps {
  label: string;
  icon?: ComponentType<IconProps>;
  /** Number shown at the end of the row. */
  count?: number;
  /** Accessible name of the count, when it is not obvious from the label. */
  countLabel?: string;
  /** Marks the item as the current view (raised surface, brand icon). */
  active?: boolean;
  /**
   * Colour of the icon, overriding the active/brand and default muted tones.
   * The status rows pass their status token so each icon keeps its colour.
   */
  iconClassName?: string;
  onClick?: () => void;
  /** Navigates through the injected router `Link` when given. */
  href?: string;
  /** Replaces the count area, e.g. an inline management menu. */
  trailing?: ReactNode;
  className?: string;
}

/**
 * Figma "Library/Rail item": a 36px row of the desktop library sidebar.
 * Navigation is a callback: the caller decides between pushing the URL and
 * toggling a filter. The row is a real button so keyboard and screen readers
 * get the active state.
 */
export function LibraryRailItem({
  label,
  icon: Icon,
  count,
  countLabel,
  active = false,
  iconClassName,
  onClick,
  href,
  trailing,
  className,
}: LibraryRailItemProps) {
  const classes = cn(
    "flex h-9 w-full items-center gap-3 rounded-md px-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/50",
    active ? "bg-nav-raised" : "hover:bg-nav-raised/60",
    className,
  );
  const content = (
    <>
      {Icon ? (
        <span
          className={cn(
            "flex size-4 shrink-0 items-center justify-center",
            iconClassName ?? (active ? "text-brand" : "text-nav-muted"),
          )}
        >
          <Icon size={16} aria-hidden />
        </span>
      ) : null}
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          active ? "font-semibold text-nav-text" : "font-normal text-nav-muted",
        )}
      >
        {label}
      </span>
      {trailing ??
        (count != undefined ? (
          <LibraryCountBadge
            count={count}
            ariaLabel={countLabel}
            className={active ? "text-nav-muted" : undefined}
          />
        ) : null)}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        aria-current={active ? "page" : undefined}
        data-slot="library-rail-item"
        data-active={active || undefined}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={classes}
      data-slot="library-rail-item"
      data-active={active || undefined}
    >
      {content}
    </button>
  );
}
