import { useMemo } from "react";
import { IconFilter } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { LibraryView } from "@repo/wrapper/server";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import {
  parseLibraryQuery,
  toLibrarySummaryFilters,
} from "#@/components/library/state/libraryQuery";

export interface LibraryMobileViewCardProps {
  view: LibraryView;
  onApply: () => void;
  className?: string;
}

/**
 * M7 saved-view card: icon, name and the "<n> jogos" count of the view's own
 * filters (a total-only summary, like the sidebar). Tapping applies the view;
 * the applied query never carries the `tab` parameter, so the games segment
 * opens with it.
 */
export function LibraryMobileViewCard({
  view,
  onApply,
  className,
}: LibraryMobileViewCardProps) {
  const { t } = useTranslation();
  const { ownerId } = useLibrary();
  const filters = useMemo(() => {
    const parsed = parseLibraryQuery(new URLSearchParams(view.query));
    const summaryFilters = toLibrarySummaryFilters(parsed);
    // The summary route has no scope parameter; favorites replay as a filter.
    if (parsed.scope === "favorites") summaryFilters.isFavorite = true;
    return summaryFilters;
  }, [view.query]);
  const summary = useLibrarySummary({ ownerId, filters, facets: [] });
  const count = summary.data?.total ?? 0;

  return (
    <button
      type="button"
      onClick={onApply}
      className={cn(
        "flex min-h-[80px] w-[150px] shrink-0 flex-col items-start gap-1.5 rounded-xl border border-nav-border bg-nav-surface px-3 py-2.5 text-left transition-colors hover:bg-nav-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
        className,
      )}
      data-slot="library-mobile-view-card"
    >
      <IconFilter size={16} aria-hidden className="shrink-0 text-brand" />
      <span className="w-full truncate text-sm font-medium text-nav-text">
        {view.name}
      </span>
      <span className="text-xs text-dimmed-1">
        {t("library.mobile.viewCard", { count })}
      </span>
    </button>
  );
}
