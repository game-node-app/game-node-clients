import { cn } from "#@/util";
import { ReactNode } from "react";

export interface GamePillOption<TValue extends string = string> {
  value: TValue;
  label: ReactNode;
  /** Optional leading icon (store logo on achievements, for example). */
  icon?: ReactNode;
}

export interface GamePillTabsProps<TValue extends string = string> {
  options: GamePillOption<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
  /** Accessible name of the group. */
  label?: string;
  className?: string;
}

/**
 * Row of filter tags ("Em alta / Recentes / Nota", "Todas / Obtidas /
 * Bloqueadas"): the active tag is brand-filled, the rest sit on the raised
 * surface. Scrolls horizontally instead of wrapping on narrow screens.
 */
export function GamePillTabs<TValue extends string = string>({
  options,
  value,
  onChange,
  label,
  className,
}: GamePillTabsProps<TValue>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex w-full items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
      data-slot="game-pill-tabs"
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
              "inline-flex h-8 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
              active
                ? "bg-brand text-[var(--gn-brand-filled-text)]"
                : "bg-nav-raised text-foreground hover:bg-panel-rail",
            )}
            data-slot="game-pill-tab"
            data-active={active || undefined}
          >
            {option.icon}
            <span className="whitespace-nowrap">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
