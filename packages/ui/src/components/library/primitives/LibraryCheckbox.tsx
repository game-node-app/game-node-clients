import { Checkbox } from "@mantine/core";
import { cn } from "#@/util";

export interface LibraryCheckboxProps {
  checked?: boolean;
  /** Mixed state: paints the brand fill with a minus icon. */
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  /** Accessible name of the checkbox. */
  label?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Figma "Library/Checkbox": 16px square, 4px radius, brand fill when checked
 * or mixed, and the canvas background with the strong line border when empty.
 * Wraps Mantine's `Checkbox` so the indeterminate state, keyboard handling and
 * the theme colour pair come from the design system.
 */
export function LibraryCheckbox({
  checked = false,
  indeterminate = false,
  onChange,
  label,
  disabled = false,
  className,
}: LibraryCheckboxProps) {
  return (
    <Checkbox
      checked={checked}
      indeterminate={indeterminate}
      onChange={(event) => onChange?.(event.currentTarget.checked)}
      disabled={disabled}
      aria-label={label}
      size="xs"
      radius={4}
      color="brand"
      classNames={{ input: "border-line-strong bg-nav-canvas" }}
      className={cn("inline-flex", className)}
      data-slot="library-checkbox"
      data-state={indeterminate ? "mixed" : checked ? "checked" : "unchecked"}
    />
  );
}
