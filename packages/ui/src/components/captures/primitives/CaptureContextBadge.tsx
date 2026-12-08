import type { ReactNode } from "react";
import { cn } from "#@/util";

export interface CaptureContextBadgeProps {
  /** Leading icon, e.g. `<IconClock size={12} />`. */
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Pill drawn over a capture image with contextual metadata: capture date,
 * photo-mode marker, spoiler hint, game measurement, etc. Always uses the
 * media pair (scrim + media ink) so it stays readable over any artwork in
 * both themes.
 */
export function CaptureContextBadge({
  icon,
  children,
  className,
}: CaptureContextBadgeProps) {
  return (
    <span
      className={cn(
        "bg-media-scrim/75 text-media border-media/15 media-ink inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur-sm",
        className,
      )}
    >
      {icon && <span className={"shrink-0"}>{icon}</span>}
      <span className={"truncate"}>{children}</span>
    </span>
  );
}
