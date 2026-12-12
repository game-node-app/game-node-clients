import { cn } from "#@/util";
import type { ReactNode } from "react";

export interface PickerChipProps {
  label: string;
  /** Dimmed suffix of the chip, e.g. the number of games of that status. */
  count?: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  /** Non-interactive tag style (the result step chips). */
  static?: boolean;
  className?: string;
}

const ROOT_CLASSES =
  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-solid px-3 transition-colors";

/**
 * Pill toggle of the picker filters (design component `Picker/Chip`, 36 px
 * high). Selected chips use the brand tint and border; unselected chips sit on
 * the raised paper surface with a muted label.
 */
const PickerChip = ({
  label,
  count,
  selected = false,
  onClick,
  disabled = false,
  static: isStatic = false,
  className,
}: PickerChipProps) => {
  const isSelected = selected && !isStatic;

  const content = (
    <>
      <span
        className={cn(
          "text-[14px] font-semibold",
          isStatic ? "leading-tight" : "leading-none",
          isSelected ? "text-brand" : "text-dimmed",
        )}
      >
        {label}
      </span>
      {count != undefined && (
        <span
          className={cn(
            "text-[12px] leading-none",
            isSelected ? "text-brand" : "text-dimmed",
          )}
        >
          {count}
        </span>
      )}
    </>
  );

  if (isStatic) {
    return (
      <span
        className={cn(
          ROOT_CLASSES,
          // Tags carry free text (platform lists): wrap instead of overflowing.
          "h-auto min-h-9 max-w-full shrink py-2 border-line bg-paper-5 text-dimmed",
          className,
        )}
      >
        {content}
      </span>
    );
  }

  return (
    <button
      type={"button"}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        ROOT_CLASSES,
        isSelected
          ? "border-brand bg-brand-tint"
          : "border-line bg-paper-5 hover:border-line-strong",
        "cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      {content}
    </button>
  );
};

export { PickerChip };
