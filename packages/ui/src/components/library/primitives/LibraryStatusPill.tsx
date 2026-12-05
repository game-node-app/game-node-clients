import { useTranslation } from "@repo/locales";
import type { LibraryEntryStatus } from "#@/components/library/state";
import { cn } from "#@/util";
import { getLibraryStatusLabelKey, LIBRARY_STATUS_TOKENS } from "./types";

export interface LibraryStatusPillProps {
  status: LibraryEntryStatus;
  /**
   * `tinted` is the status colour at 12% (filters, panel, table);
   * `onCanvas` paints the pill on the page canvas so it reads over a cover;
   * `option` is a neutral, unselected choice that keeps only the coloured dot.
   */
  variant?: "tinted" | "onCanvas" | "option";
  /** Hides the 6px dot, leaving only the label. */
  showDot?: boolean;
  /** Overrides the translated status name. */
  label?: string;
  className?: string;
}

/**
 * Figma "Library/Status pill": a 22px pill with a 6px dot and a 12px medium
 * label, in the status colour. Presentational only; the parent owns the
 * current status and any menu.
 */
export function LibraryStatusPill({
  status,
  variant = "tinted",
  showDot = true,
  label,
  className,
}: LibraryStatusPillProps) {
  const { t } = useTranslation();
  const tokens = LIBRARY_STATUS_TOKENS[status];

  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full px-2 text-xs font-medium leading-none whitespace-nowrap",
        variant === "onCanvas"
          ? ["bg-nav-canvas", tokens.text]
          : variant === "option"
            ? "border border-nav-border bg-transparent text-nav-muted"
            : [tokens.background, tokens.text],
        className,
      )}
      data-slot="library-status-pill"
      data-status={status}
    >
      {showDot ? (
        <span
          aria-hidden
          className={cn("size-1.5 shrink-0 rounded-full", tokens.dot)}
        />
      ) : null}
      {label ?? t(getLibraryStatusLabelKey(status))}
    </span>
  );
}
