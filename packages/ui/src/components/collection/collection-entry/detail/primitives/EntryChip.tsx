import { useTranslation } from "@repo/locales";
import { IconPlus, IconX } from "@tabler/icons-react";
import { cn } from "#@/util";

export interface EntryChipProps {
  /** Already-translated value (platform abbreviation/name or collection name). */
  label: string;
  /** Removes the value from the record. */
  onRemove: () => void;
  /** Accessible name of the remove button; defaults to the label. */
  removeLabel?: string;
  className?: string;
}

/**
 * Figma `Entry/Chip` (`Componentes · Página do jogo`): a removable pill used by
 * every multi-value field of the record. Text-only — the platform icons of the
 * first draft were dropped in R0.
 */
export function EntryChip({
  label,
  onRemove,
  removeLabel,
  className,
}: EntryChipProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-[6px] rounded-full border border-nav-border bg-nav-raised py-[5px] pl-[10px] pr-[8px] text-[12px] font-medium text-nav-text",
        className,
      )}
      data-slot="entry-chip"
    >
      <span className="min-w-0 truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel ?? label}
        className="shrink-0 text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <IconX size={12} aria-hidden />
      </button>
    </span>
  );
}

export interface EntryAddChipProps {
  /** Already-translated label; defaults to the record "Add" copy. */
  label?: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Dashed "Add" pill of the record fields. Opens the field's picker (platforms
 * or collections).
 */
export function EntryAddChip({
  label,
  onClick,
  disabled = false,
  className,
}: EntryAddChipProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-[4px] rounded-full border border-dashed border-nav-border py-[5px] pl-[8px] pr-[10px] text-[12px] font-medium text-nav-muted transition-colors hover:border-line-strong hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      data-slot="entry-add-chip"
    >
      <IconPlus size={12} aria-hidden />
      {label ?? t("library.entryPage.record.add")}
    </button>
  );
}
