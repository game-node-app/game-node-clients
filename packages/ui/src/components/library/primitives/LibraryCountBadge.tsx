import { cn } from "#@/util";

export interface LibraryCountBadgeProps {
  count: number;
  /**
   * `brand` is the filled toolbar badge, `subtle` the filter-group counter
   * and `plain` the dimmed number of rail items and pickers.
   */
  variant?: "brand" | "subtle" | "plain";
  /** Shows `{{max}}+` above this value. */
  max?: number;
  className?: string;
  /** Accessible name when the number is not obvious from its surroundings. */
  ariaLabel?: string;
}

/**
 * The count bubble used by toolbar buttons (filled brand, 18px), filter group
 * headers (tinted brand, 10px) and rail items (plain dimmed number).
 */
export function LibraryCountBadge({
  count,
  variant = "plain",
  max,
  className,
  ariaLabel,
}: LibraryCountBadgeProps) {
  const text = max != undefined && count > max ? `${max}+` : String(count);

  if (variant === "plain") {
    return (
      <span
        aria-label={ariaLabel}
        className={cn("text-xs text-dimmed-1 tabular-nums", className)}
        data-slot="library-count-badge"
      >
        {text}
      </span>
    );
  }

  return (
    <span
      aria-label={ariaLabel}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full tabular-nums leading-none",
        variant === "brand"
          ? "h-[18px] min-w-[18px] bg-brand px-1.5 text-xs font-semibold text-brand-filled-text"
          : "h-[18px] min-w-[18px] bg-brand/[0.12] px-1.5 text-[10px] font-semibold text-brand",
        className,
      )}
      data-slot="library-count-badge"
      data-variant={variant}
    >
      {text}
    </span>
  );
}
