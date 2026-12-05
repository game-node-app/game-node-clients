import type { ReactNode } from "react";
import { cn } from "#@/util";

export interface FilterChipToggleProps {
  selected: boolean;
  onClick: () => void;
  label: string;
  count?: number;
  leading?: ReactNode;
  /**
   * `chip` is the rounded W3/M2 pill, `segment` the rectangular rating
   * segment and `mobile` the larger canvas pill of the bottom sheet.
   */
  variant?: "chip" | "segment" | "mobile";
  disabled?: boolean;
  optionKey?: string;
  className?: string;
}

/**
 * A selectable filter chip. Selected options use the Figma accent-subtle
 * background, brand border and brand text.
 */
export function FilterChipToggle({
  selected,
  onClick,
  label,
  count,
  leading,
  variant = "chip",
  disabled = false,
  optionKey,
  className,
}: FilterChipToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      data-filter-option={optionKey}
      data-checked={selected ? "true" : "false"}
      className={cn(
        "inline-flex items-center border font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-default disabled:opacity-60",
        variant === "segment"
          ? "justify-center gap-1 rounded-lg px-2.5 py-2 text-xs"
          : variant === "mobile"
            ? "gap-1.5 rounded-full px-3 py-2 text-xs"
            : "gap-1.5 rounded-full px-2.5 py-1 text-xs",
        selected
          ? "border-brand bg-nav-accent-subtle text-brand"
          : variant === "mobile"
            ? "border-nav-border bg-nav-canvas text-nav-text hover:border-line-strong"
            : "border-nav-border bg-nav-surface text-nav-muted hover:text-nav-text",
        className,
      )}
    >
      {leading ? (
        <span className="inline-flex shrink-0 items-center">{leading}</span>
      ) : null}
      <span className="whitespace-nowrap">{label}</span>
      {count != null ? (
        <span
          className={cn(
            "text-xs tabular-nums",
            selected ? "text-brand/80" : "text-dimmed-1",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}
