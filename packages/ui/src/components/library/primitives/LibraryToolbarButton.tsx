import type { ButtonHTMLAttributes, ComponentType, ReactNode } from "react";
import { IconChevronDown, type IconProps } from "@tabler/icons-react";
import { cn } from "#@/util";
import { LibraryCountBadge } from "./LibraryCountBadge";

export interface LibraryToolbarButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon?: ComponentType<IconProps>;
  /** Button label. Required unless `children` is given. */
  label?: string;
  children?: ReactNode;
  /** Filled brand count bubble before the chevron (active filters). */
  count?: number;
  countLabel?: string;
  /** Raised background: open menu or enabled toggle. */
  active?: boolean;
  /** Brand-tinted background and border: selection or reorder mode. */
  accent?: boolean;
  /** Trailing chevron for menu triggers. */
  chevron?: boolean;
  /** Square 36x36 icon button without a label. */
  iconOnly?: boolean;
  className?: string;
}

/**
 * Figma "Library/Toolbar button": 36px tall, 1px border, 8px radius.
 * Used by every toolbar control (search-adjacent buttons, Filtros, Ordenar,
 * Agrupar, Exibição, Selecionar, Concluir seleção, Reordenar).
 */
export function LibraryToolbarButton({
  icon: Icon,
  label,
  children,
  count,
  countLabel,
  active = false,
  accent = false,
  chevron = false,
  iconOnly = false,
  className,
  type = "button",
  ...rest
}: LibraryToolbarButtonProps) {
  const content = children ?? label;

  return (
    <button
      {...rest}
      type={type}
      aria-label={iconOnly ? (rest["aria-label"] ?? label) : rest["aria-label"]}
      className={cn(
        "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-not-allowed disabled:opacity-50",
        iconOnly ? "size-9 p-0" : "px-3",
        accent
          ? "border-brand bg-brand/[0.12] text-nav-text"
          : active
            ? "border-nav-border bg-nav-raised text-nav-text"
            : "border-nav-border bg-nav-surface text-nav-text hover:bg-nav-raised",
        className,
      )}
      data-slot="library-toolbar-button"
      data-active={active || undefined}
      data-accent={accent || undefined}
    >
      {Icon ? <Icon size={16} aria-hidden className="shrink-0" /> : null}
      {!iconOnly && content != undefined ? (
        <span className="min-w-0 truncate">{content}</span>
      ) : null}
      {count != undefined ? (
        <LibraryCountBadge
          count={count}
          variant="brand"
          ariaLabel={countLabel}
        />
      ) : null}
      {chevron ? (
        <IconChevronDown size={14} aria-hidden className="shrink-0" />
      ) : null}
    </button>
  );
}
