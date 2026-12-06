import { IconChevronDown } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { LIBRARY_STATE_SECONDARY_BUTTON_CLASS } from "./statesShared";

export interface LibraryEndOfListProps {
  /** Entries loaded so far. */
  loaded: number;
  /** Total entries that match the current filters. */
  total: number;
  /** Hides the button when omitted (end reached, or no infinite scroll). */
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  loadMoreLabel?: string;
  className?: string;
}

/**
 * Figma "Fim da página": the loaded/total progress bar, the "Mostrando N de
 * M jogos" line and the "Carregar mais" button that alternates with the
 * infinite scroll observer.
 */
export function LibraryEndOfList({
  loaded,
  total,
  onLoadMore,
  isLoadingMore = false,
  loadMoreLabel,
  className,
}: LibraryEndOfListProps) {
  const { t } = useTranslation();
  const safeTotal = Math.max(0, total);
  const safeLoaded = Math.min(Math.max(0, loaded), safeTotal || loaded);
  const percent =
    safeTotal > 0 ? Math.min(100, (safeLoaded / safeTotal) * 100) : 0;

  return (
    <div
      className={cn(
        "flex w-full flex-col items-center gap-2.5 pt-2",
        className,
      )}
      data-slot="library-end-of-list"
    >
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={safeLoaded}
        aria-label={t("library.states.end.progress", {
          loaded: safeLoaded,
          total: safeTotal,
        })}
        className="h-1 w-[280px] max-w-full overflow-hidden rounded-full bg-nav-raised"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-xs text-nav-muted">
        {t("library.states.end.showing", {
          loaded: safeLoaded,
          total: safeTotal,
          count: safeTotal,
        })}
      </p>
      {onLoadMore ? (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoadingMore}
          className={LIBRARY_STATE_SECONDARY_BUTTON_CLASS}
        >
          <IconChevronDown size={16} aria-hidden />
          {isLoadingMore
            ? t("library.states.end.loadingMore")
            : (loadMoreLabel ?? t("library.states.end.loadMore"))}
        </button>
      ) : null}
    </div>
  );
}
