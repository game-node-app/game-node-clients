import { cn } from "#@/util";
import { ButtonHTMLAttributes, ReactNode } from "react";

export interface GameStorePillProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Store logo, drawn at 20 px inside the pill. */
  icon?: ReactNode;
  label: ReactNode;
  /** The selected store is brand-filled; the rest stay on the raised surface. */
  active?: boolean;
}

/**
 * Rounded store pill of the achievements tab (store logo + name, brand when
 * selected) with an optional left-side aggregate value.
 */
export function GameStorePill({
  icon,
  label,
  active = false,
  className,
  type = "button",
  ...others
}: GameStorePillProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
        active
          ? "bg-brand text-[var(--gn-brand-filled-text)]"
          : "bg-nav-raised text-foreground hover:bg-panel-rail",
        className,
      )}
      data-slot="game-store-pill"
      data-active={active || undefined}
      {...others}
    >
      {icon != undefined && (
        <span className="flex size-5 shrink-0 items-center justify-center">
          {icon}
        </span>
      )}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}
