import { IconBookmark } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface FiltersFooterProps {
  /** Server count for the draft filters. */
  filtered: number;
  /** Count of the whole current scope. */
  total: number;
  onClear: () => void;
  onSaveView: () => void;
  onApply: () => void;
  /**
   * `panel`: one row (popover). `drawer`: the preview above a right-aligned
   * actions row, since the 420 px drawer cannot fit both on one line.
   * `sheet`: the mobile sheet keeps "Limpar (n)" in its header.
   */
  variant?: "panel" | "drawer" | "sheet";
  disabled?: boolean;
  className?: string;
}

/**
 * Shared footer of the filter surfaces: the live "<n> de <total>" preview and
 * the "Limpar tudo", "Salvar como visão" and "Mostrar <n> jogos" actions.
 */
export function FiltersFooter({
  filtered,
  total,
  onClear,
  onSaveView,
  onApply,
  variant = "panel",
  disabled = false,
  className,
}: FiltersFooterProps) {
  const { t } = useTranslation();
  const isPanel = variant === "panel" || variant === "drawer";
  const preview = t("library.filters.footer.preview", {
    count: filtered,
    filtered: "",
    total,
  }).trim();

  return (
    <div
      className={cn(
        "flex w-full shrink-0 flex-col gap-2 border-t border-nav-border bg-nav-surface px-4 py-3",
        variant === "panel" && "flex-row items-center gap-2",
        variant === "sheet" && "pb-6",
        className,
      )}
      data-slot="library-filters-footer"
    >
      <p className="min-w-0 text-sm text-nav-muted">
        <span className="font-semibold text-nav-text tabular-nums">
          {filtered}
        </span>{" "}
        {preview}
      </p>
      {variant === "panel" ? <div className="flex-1" /> : null}
      <div
        className={cn(
          "flex items-center gap-2",
          variant === "panel" && "shrink-0",
          variant === "drawer" && "justify-end",
        )}
      >
        {isPanel ? (
          <button
            type="button"
            onClick={onClear}
            className="h-9 rounded px-4 text-sm font-medium text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
            data-slot="library-filters-clear"
          >
            {t("library.filters.footer.clearAll")}
          </button>
        ) : null}
        <button
          type="button"
          onClick={onSaveView}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-1.5 rounded border border-nav-border bg-nav-raised px-4 text-sm font-medium text-nav-text transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
            variant === "sheet" && "h-12 flex-1 rounded-xl",
          )}
          data-slot="library-filters-save"
        >
          {isPanel ? <IconBookmark size={16} aria-hidden /> : null}
          {t("library.filters.footer.saveAsView")}
        </button>
        <button
          type="button"
          onClick={onApply}
          disabled={disabled}
          className={cn(
            "h-9 items-center justify-center rounded bg-brand px-4 text-sm font-semibold text-brand-filled-text transition-colors hover:bg-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-default disabled:opacity-60",
            variant === "sheet"
              ? "flex h-12 flex-[1.4] rounded-xl"
              : "inline-flex",
          )}
          data-slot="library-filters-apply"
        >
          {t("library.filters.footer.showGames", { count: filtered })}
        </button>
      </div>
    </div>
  );
}
