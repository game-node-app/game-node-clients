import type { LibraryEntryStatus } from "#@/components/library/state";
import { cn } from "#@/util";
import { LIBRARY_STATUS_TOKENS } from "./types";

export interface LibraryStatusDotProps {
  status: LibraryEntryStatus;
  /** Diameter in pixels. Figma uses 6px on pills and 8px on group headers. */
  size?: number;
  className?: string;
}

/**
 * A single status dot in the status colour. Used by grouped section headers,
 * filter rows, the cover menu submenu and the mobile status chips.
 */
export function LibraryStatusDot({
  status,
  size = 8,
  className,
}: LibraryStatusDotProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 rounded-full",
        LIBRARY_STATUS_TOKENS[status].dot,
        className,
      )}
      style={{ width: size, height: size }}
      data-slot="library-status-dot"
      data-status={status}
    />
  );
}
