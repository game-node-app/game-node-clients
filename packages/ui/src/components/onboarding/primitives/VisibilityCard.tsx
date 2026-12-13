import type { ReactNode } from "react";
import { cn } from "#@/util";
import classes from "./VisibilityCard.module.css";

export interface VisibilityCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onSelect: () => void;
  className?: string;
}

/**
 * Single-select visibility option of the preferences step (radio semantics).
 * The selected card gets the brand border and tint; the group wrapping these
 * cards owns `role="radiogroup"`.
 */
export function VisibilityCard({
  icon,
  title,
  description,
  checked,
  onSelect,
  className,
}: VisibilityCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      className={cn(classes.card, checked && classes.checked, className)}
      onClick={onSelect}
    >
      <span className={classes.header}>
        <span className={classes.icon} aria-hidden="true">
          {icon}
        </span>
        <span className={classes.title}>{title}</span>
      </span>
      <span className={classes.description}>{description}</span>
    </button>
  );
}
