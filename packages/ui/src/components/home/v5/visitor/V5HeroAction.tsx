import type { ReactNode } from "react";
import { cn, Link } from "#@/util";

export type V5HeroActionVariant = "primary" | "neutral" | "clear";

const VARIANTS: Record<V5HeroActionVariant, string> = {
  // Home v4 / Botão "Primário": laranja da marca, texto escuro.
  primary:
    "bg-brand text-brand-filled-text hover:bg-brand-4 disabled:hover:bg-brand",
  // Home v4 / Botão "Neutro": branco translúcido sobre o fundo do tema.
  neutral:
    "bg-foreground/[0.12] text-foreground hover:bg-foreground/20 disabled:hover:bg-foreground/[0.12]",
  // Home v4 / Botão "Claro": fundo claro com o texto invertido do tema.
  clear:
    "bg-foreground text-body hover:bg-foreground/90 disabled:hover:bg-foreground",
};

const BASE =
  "inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-[18px] text-[14px] font-semibold leading-[1.4] whitespace-nowrap no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-default disabled:opacity-60";

interface V5HeroActionProps {
  children: ReactNode;
  variant?: V5HeroActionVariant;
  /** Renders a router link instead of a button. */
  href?: string;
  /** App-wide route outside the mobile tab prefix (e.g. the auth screen). */
  absolute?: boolean;
  onClick?: () => void;
  className?: string;
  fullWidth?: boolean;
  disabled?: boolean;
}

/**
 * The hero buttons of Home V5 (Figma "Home v4 / Botão": Primário, Claro and
 * Neutro), shared by the visitor hero, the playable Daily and the first-visit
 * hero. The wave-1 shared primitives replace this local copy.
 */
export function V5HeroAction({
  children,
  variant = "primary",
  href,
  absolute,
  onClick,
  className,
  fullWidth,
  disabled,
}: V5HeroActionProps) {
  const classes = cn(BASE, VARIANTS[variant], fullWidth && "w-full", className);

  if (href && !disabled) {
    return (
      <Link
        href={href}
        absolute={absolute}
        className={classes}
        onClick={onClick}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
