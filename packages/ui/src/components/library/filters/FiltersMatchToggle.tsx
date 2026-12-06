import { useTranslation } from "@repo/locales";
import type { LibraryMatch } from "#@/components/library/state/libraryQuery";
import { cn } from "#@/util";

export interface FiltersMatchToggleProps {
  value: LibraryMatch;
  onChange: (value: LibraryMatch) => void;
  className?: string;
}

/**
 * W3 "Todos os filtros" / "Qualquer filtro" switch. "Any" reaches the listing
 * request as `match=any` only after the panel is applied.
 */
export function FiltersMatchToggle({
  value,
  onChange,
  className,
}: FiltersMatchToggleProps) {
  const { t } = useTranslation();
  const options: Array<{ value: LibraryMatch; label: string }> = [
    { value: "all", label: t("library.filters.matchAll") },
    { value: "any", label: t("library.filters.matchAny") },
  ];

  return (
    <div
      role="radiogroup"
      aria-label={t("library.filters.title")}
      className={cn(
        "flex items-center gap-0.5 rounded-lg border border-nav-border bg-nav-canvas p-0.5",
        className,
      )}
    >
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            data-match-mode={option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
              selected
                ? "bg-nav-raised text-nav-text"
                : "text-dimmed-1 hover:text-nav-muted",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
