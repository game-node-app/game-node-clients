import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "#@/util";
import styles from "./ReviewSideRail.module.css";

export interface ReviewSideRailProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  /** Spacing between the rail sections. */
  spacing?: "compact" | "comfortable";
}

/**
 * Sticky right rail of the review screens (feed, profile and game page). It
 * scrolls only its `ReviewAuthorRail` list; the remaining sections stay put.
 */
export function ReviewSideRail({
  children,
  className,
  spacing = "compact",
  ...props
}: ReviewSideRailProps) {
  return (
    <aside
      className={cn(styles.rail, className)}
      data-spacing={spacing}
      data-slot="review-side-rail"
      {...props}
    >
      {children}
    </aside>
  );
}
