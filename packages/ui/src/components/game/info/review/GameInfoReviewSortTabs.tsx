import { cn } from "#@/util";
import { ReactNode } from "react";

export interface GameReviewSortOption<TValue extends string = string> {
  value: TValue;
  label: ReactNode;
}

export interface GameInfoReviewSortTabsProps<TValue extends string = string> {
  options: GameReviewSortOption<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
  /** Accessible name of the filter group. */
  label?: string;
  className?: string;
}

/**
 * "Badge/Tag filter" row of the community reviews (`Em alta / Recentes /
 * Nota`): 32 px tall chips, 24 px side padding, 4 px radius, 14 px medium. The
 * selected chip is brand-filled, the rest sit on the raised surface. Scrolls
 * instead of wrapping on narrow screens.
 */
export function GameInfoReviewSortTabs<TValue extends string = string>({
  options,
  value,
  onChange,
  label,
  className,
}: GameInfoReviewSortTabsProps<TValue>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex w-full items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:w-auto lg:shrink-0",
        className,
      )}
      data-slot="game-review-sort-tabs"
    >
      {options.map((option) => {
        const active = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center justify-center rounded-sm px-6 text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-focus/60 focus-visible:outline-none",
              active
                ? "bg-brand text-[var(--gn-brand-filled-text)]"
                : "bg-nav-raised text-foreground hover:bg-panel-rail",
            )}
            data-slot="game-review-sort-tab"
            data-active={active || undefined}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
