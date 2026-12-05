import { IconX } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface LibraryFilterChipProps {
  /** Group label without the colon ("Plataforma"). Omit for a value-only chip. */
  label?: string;
  /** Human-readable selected values ("PC, PS5"). */
  value: string;
  /** Renders the remove button and calls this when it is pressed. */
  onRemove?: () => void;
  /** Accessible name of the remove button. */
  removeLabel?: string;
  /** Smaller variant used by the no-results state and the mobile chip row. */
  compact?: boolean;
  className?: string;
}

/**
 * Figma "Library/Filter chip": a 28px rounded pill with a muted group label,
 * a semibold value and an optional remove button.
 */
export function LibraryFilterChip({
  label,
  value,
  onRemove,
  removeLabel,
  compact = false,
  className,
}: LibraryFilterChipProps) {
  const { t } = useTranslation();
  const displayLabel = label
    ? label.endsWith(":")
      ? label
      : `${label}:`
    : undefined;
  const accessibleRemoveLabel =
    removeLabel ?? t("library.chips.remove", { label: displayLabel ?? value });

  return (
    <span
      className={cn(
        "inline-flex min-w-0 max-w-full items-center rounded-full border border-nav-border bg-nav-raised text-nav-muted",
        compact ? "h-6 gap-1 py-1 pl-2.5 pr-2" : "h-7 gap-1.5 pl-2.5 pr-2",
        className,
      )}
      data-slot="library-filter-chip"
    >
      {displayLabel ? (
        <span className="shrink-0 text-xs leading-none">{displayLabel}</span>
      ) : null}
      <span
        className={cn(
          "min-w-0 truncate text-xs leading-none text-nav-text",
          compact ? "font-medium" : "font-semibold",
        )}
      >
        {value}
      </span>
      {onRemove ? (
        <button
          type="button"
          aria-label={accessibleRemoveLabel}
          onClick={onRemove}
          className={
            "-mr-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          }
        >
          <IconX size={compact ? 10 : 12} aria-hidden />
        </button>
      ) : null}
    </span>
  );
}
