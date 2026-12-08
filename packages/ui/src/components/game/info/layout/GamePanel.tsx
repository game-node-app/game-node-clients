import { cn } from "#@/util";
import { PropsWithChildren, ReactNode } from "react";

export interface GamePanelProps extends PropsWithChildren {
  /** Panel heading, rendered in the 16px semibold title style. */
  title?: ReactNode;
  /**
   * Right-aligned action of the title row: a "Ver todas" link, a count or the
   * XP label. Callers paint it brand-colored when it reads as a link.
   */
  action?: ReactNode;
  /** Removes the inner padding for panels whose child is edge-to-edge media. */
  noPadding?: boolean;
  className?: string;
  contentClassName?: string;
}

/**
 * Card used across the game page (design `color/paper/7`, radius 16 desktop /
 * 12 mobile, 24/16 px padding) with an optional title row and right action.
 */
export function GamePanel({
  title,
  action,
  noPadding = false,
  className,
  contentClassName,
  children,
}: GamePanelProps) {
  return (
    <section
      className={cn(
        "flex w-full flex-col gap-3 overflow-clip rounded-xl border border-solid border-line bg-paper-7 lg:gap-4 lg:rounded-2xl",
        !noPadding && "p-4 lg:p-6",
        className,
      )}
      data-slot="game-panel"
    >
      {(title != undefined || action != undefined) && (
        <header
          className={cn(
            "flex items-center justify-between gap-3",
            noPadding && "px-4 pt-4 lg:px-6 lg:pt-6",
          )}
        >
          {title != undefined && (
            <h2 className="min-w-0 text-[16px] leading-snug font-semibold text-foreground">
              {title}
            </h2>
          )}
          {action != undefined && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children != undefined && (
        <div className={cn("flex min-w-0 flex-col gap-3", contentClassName)}>
          {children}
        </div>
      )}
    </section>
  );
}
