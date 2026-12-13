import { IconCheck } from "@tabler/icons-react";
import { cn } from "#@/util";
import classes from "./ChoiceChip.module.css";

export interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onToggle: () => void;
  className?: string;
}

/**
 * Toggle chip of platforms, genres and the compact visibility choice. Uses
 * `aria-pressed`; the check mark is decorative and only shown when selected.
 */
export function ChoiceChip({
  label,
  selected,
  onToggle,
  className,
}: ChoiceChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(classes.chip, selected && classes.selected, className)}
      onClick={onToggle}
    >
      {selected ? (
        <IconCheck className={classes.check} size={12} stroke={2.6} />
      ) : null}
      <span className={classes.label}>{label}</span>
    </button>
  );
}
