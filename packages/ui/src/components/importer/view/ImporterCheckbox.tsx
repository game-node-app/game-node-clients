import { cn } from "#@/util";
import { IconCheck, IconMinus } from "@tabler/icons-react";
import type { MouseEventHandler } from "react";

export type ImporterCheckboxState = "unchecked" | "checked" | "indeterminate";

export interface ImporterCheckboxProps {
  state: ImporterCheckboxState;
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  "aria-label"?: string;
}

/**
 * 16px tri-state checkbox shared by the importer rows and the "select all"
 * control. It is a real button so keyboard users can reach and toggle it.
 */
const ImporterCheckbox = ({
  state,
  disabled = false,
  onClick,
  className,
  "aria-label": ariaLabel,
}: ImporterCheckboxProps) => {
  const isFilled = state !== "unchecked";

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === "indeterminate" ? "mixed" : state === "checked"}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-solid p-0 transition-colors",
        isFilled
          ? "border-brand bg-brand text-brand-filled-text"
          : "border-line-strong bg-transparent",
        disabled && "pointer-events-none opacity-45",
        className,
      )}
    >
      {state === "checked" && <IconCheck size={12} stroke={2.5} />}
      {state === "indeterminate" && <IconMinus size={12} stroke={2.5} />}
    </button>
  );
};

export { ImporterCheckbox };
