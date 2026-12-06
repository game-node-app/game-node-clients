import { forwardRef, type ReactNode } from "react";
import { Tooltip } from "@mantine/core";
import { cn } from "#@/util";

export interface EntryIconButtonProps {
  /** Nested icon instance (Figma `Entry/Icon button` expects a 16px icon). */
  icon: ReactNode;
  /** Accessible name of the button. */
  label: string;
  /** Optional Mantine tooltip shown on hover/focus. */
  tooltip?: string;
  /** Active state, e.g. a favorited entry: accent fill and brand border. */
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  /** 36×36 on desktop; 40×40 with the mobile bottom-sheet paddings. */
  size?: "desktop" | "mobile";
  "data-slot"?: string;
}

/**
 * Figma `Entry/Icon button` (`Componentes · Página do jogo`): a 36×36 square
 * button with a raised surface and a subtle border. The active state (favorite)
 * swaps to the accent fill with a brand border.
 *
 * Forwards its ref so it also works as a Mantine `Menu.Target` child.
 */
export const EntryIconButton = forwardRef<
  HTMLButtonElement,
  EntryIconButtonProps
>(function EntryIconButton(
  {
    icon,
    label,
    tooltip,
    active = false,
    disabled = false,
    onClick,
    className,
    size = "desktop",
    "data-slot": dataSlot = "entry-icon-button",
  },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60",
        size === "mobile"
          ? "size-11 rounded-[10px]"
          : "size-9 rounded-[8px] p-[9px]",
        active
          ? "border-brand bg-nav-accent-subtle text-brand"
          : "border-nav-border bg-nav-raised text-nav-muted hover:text-nav-text",
        className,
      )}
      data-slot={dataSlot}
      data-active={active || undefined}
    >
      {icon}
    </button>
  );

  if (tooltip == null || tooltip.length === 0) return button;

  return <Tooltip label={tooltip}>{button}</Tooltip>;
});
