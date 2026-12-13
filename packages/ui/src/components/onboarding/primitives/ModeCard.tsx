import type { ReactNode } from "react";
import { IconCheck } from "@tabler/icons-react";
import { cn } from "#@/util";
import classes from "./ModeCard.module.css";

export interface ModeCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

/**
 * Multi-select focus mode of the preferences step. Checkbox semantics: the
 * whole row is the control, `aria-checked` tracks the draft.
 */
export function ModeCard({
  icon,
  title,
  description,
  checked,
  onChange,
  className,
}: ModeCardProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      className={cn(classes.card, checked && classes.checked, className)}
      onClick={() => onChange(!checked)}
    >
      <span className={classes.iconTile} aria-hidden="true">
        {icon}
      </span>

      <span className={classes.copy}>
        <span className={classes.title}>{title}</span>
        <span className={classes.description}>{description}</span>
      </span>

      <span className={classes.selector} aria-hidden="true">
        {checked ? <IconCheck size={13} stroke={3} /> : null}
      </span>
    </button>
  );
}
