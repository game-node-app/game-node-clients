import type { ReactNode } from "react";
import { LibraryCheckbox } from "#@/components/library/primitives/LibraryCheckbox";
import { cn } from "#@/util";

export interface FilterCheckboxRowProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** Facet count shown at the trailing edge. */
  count?: number;
  /** Status dot, platform icon or folder icon before the label. */
  leading?: ReactNode;
  disabled?: boolean;
  /** Test hook: `<group>:<value>`. */
  optionKey?: string;
  className?: string;
}

/**
 * A checkbox option row of the filter panel: checkbox, optional icon, label
 * and the summary count. The whole row toggles on click; the checkbox keeps
 * its own keyboard handling.
 */
export function FilterCheckboxRow({
  checked,
  onChange,
  label,
  count,
  leading,
  disabled = false,
  optionKey,
  className,
}: FilterCheckboxRowProps) {
  const toggle = () => {
    if (!disabled) onChange(!checked);
  };

  return (
    <div
      className={cn(
        "flex w-full items-center gap-2 py-1",
        disabled ? "cursor-default opacity-60" : "cursor-pointer",
        className,
      )}
      data-filter-option={optionKey}
      data-checked={checked ? "true" : "false"}
      onClick={toggle}
    >
      <span
        className="inline-flex shrink-0"
        onClick={(event) => event.stopPropagation()}
      >
        <LibraryCheckbox
          checked={checked}
          onChange={(next) => onChange(next)}
          label={label}
          disabled={disabled}
        />
      </span>
      {leading ? (
        <span className="inline-flex shrink-0 items-center">{leading}</span>
      ) : null}
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          checked ? "text-nav-text" : "text-nav-muted",
        )}
      >
        {label}
      </span>
      {count != null ? (
        <span className="shrink-0 text-xs text-dimmed-1 tabular-nums">
          {count}
        </span>
      ) : null}
    </div>
  );
}
