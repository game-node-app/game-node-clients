import { cn } from "#@/util";
import { ReactNode } from "react";

export interface GameInfoTabLayoutProps {
  /** Wide left column (760 px on the design, fluid below that). */
  main: ReactNode;
  /** Fixed 360 px right column (400 px from `2xl`). Omitted for single-column tabs. */
  side?: ReactNode;
  /**
   * Which column comes first when the tab is stacked below `lg`. The design
   * puts the score/section panels after the main list on most tabs, but some
   * tabs lead with a summary card.
   * @default "main-first"
   */
  mobileOrder?: "main-first" | "side-first";
  /**
   * Keeps the side column in the viewport while the main column scrolls, for
   * panels that follow a selected item (e.g. the discussion comments).
   */
  sideSticky?: boolean;
  /**
   * Below `lg`, dissolve both columns (`display: contents`) so their children
   * share a single column and can be interleaved with `order-*` utilities. The
   * overview tab uses it to follow the mobile section order of the design,
   * which mixes main and side panels. Columns stay intact from `lg` up.
   */
  flattenOnMobile?: boolean;
  /**
   * Extra classes of the side column. Tabs whose side panel only exists on
   * desktop pass `"hidden lg:block"`; a hidden column takes no gap in the
   * stacked layout.
   */
  sideClassName?: string;
  className?: string;
}

/**
 * Two-column body of a game tab: 760 px main + 360 px side (400 px from `2xl`)
 * with a 24 px gap, collapsing to a single column below `lg`.
 */
export function GameInfoTabLayout({
  main,
  side,
  mobileOrder = "main-first",
  sideSticky = false,
  flattenOnMobile = false,
  sideClassName,
  className,
}: GameInfoTabLayoutProps) {
  if (side == undefined) {
    return (
      <div
        className={cn("w-full min-w-0", className)}
        data-slot="game-tab-layout"
      >
        {main}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:gap-6",
        className,
      )}
      data-slot="game-tab-layout"
      data-mobile-order={mobileOrder}
      data-flatten-on-mobile={flattenOnMobile ? "true" : undefined}
    >
      <div
        className={cn(
          "min-w-0 flex-1",
          flattenOnMobile && "contents lg:flex lg:flex-col lg:gap-4",
          !flattenOnMobile &&
            mobileOrder === "side-first" &&
            "order-2 lg:order-1",
        )}
        data-slot="game-tab-main"
      >
        {main}
      </div>
      <div
        className={cn(
          "w-full min-w-0 shrink-0 lg:w-[360px] 2xl:w-[400px]",
          flattenOnMobile && "contents lg:flex lg:flex-col lg:gap-4",
          !flattenOnMobile &&
            (mobileOrder === "side-first" ? "order-1 lg:order-2" : "order-2"),
          sideSticky &&
            "lg:sticky lg:top-[72px] lg:max-h-[calc(100dvh-96px)] lg:overflow-y-auto",
          sideClassName,
        )}
        data-slot="game-tab-side"
      >
        {side}
      </div>
    </div>
  );
}
