import { IconSearch } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface FiltersSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/**
 * W3 "Buscar filtro": hides the groups that do not match the typed text. It
 * filters the visible panel only and never touches the draft query.
 */
export function FiltersSearchInput({
  value,
  onChange,
  className,
}: FiltersSearchInputProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        "flex h-8 w-full items-center gap-2 rounded-lg border border-nav-border bg-nav-surface px-2.5",
        className,
      )}
    >
      <IconSearch size={14} aria-hidden className="shrink-0 text-dimmed-1" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={t("library.filters.searchPlaceholder")}
        aria-label={t("library.filters.searchPlaceholder")}
        className="min-w-0 flex-1 bg-transparent text-xs text-nav-text placeholder:text-dimmed-1 focus:outline-none"
        data-slot="library-filters-search"
      />
    </div>
  );
}
