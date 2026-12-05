import { IconCircleCheck } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useActiveLibraryChips } from "#@/components/library/desktop/useActiveLibraryChips";
import { LibraryFilterChip } from "#@/components/library/primitives/LibraryFilterChip";
import { getLibrarySortShortLabelKey } from "#@/components/library/state/presets";

export interface LibraryMobileActiveFiltersProps {
  /** Server total for the current filters ("<n> jogos · <sort>"). */
  total: number;
  className?: string;
}

/**
 * M1 active filters row: the horizontally scrollable removable chips and the
 * right-aligned "<n> jogos · <ordenação>" summary share one line. The status
 * group is represented by the status chips and the search by the input, so
 * neither gets a removable chip here. The owner enters the multi-selection
 * mode from the same line ("Selecionar", Figma M4).
 */
export function LibraryMobileActiveFilters({
  total,
  className,
}: LibraryMobileActiveFiltersProps) {
  const { t } = useTranslation();
  const {
    query,
    patchQuery,
    isOwner,
    selectionMode,
    reorderMode,
    setSelectionMode,
  } = useLibrary();
  const chips = useActiveLibraryChips().filter(
    (chip) =>
      chip.key !== "search" &&
      // A single status is already represented by the status chips row.
      !(chip.key === "status" && query.status.length <= 1),
  );
  const sortLabel = t(
    getLibrarySortShortLabelKey(query.sort, query.dir) as never,
  );

  return (
    <div
      className={cn("flex w-full items-center gap-2", className)}
      data-slot="library-mobile-active-filters"
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map((chip) => (
          <LibraryFilterChip
            key={chip.key}
            value={chip.value}
            compact
            onRemove={() => patchQuery(chip.clear)}
            className="shrink-0"
          />
        ))}
      </div>

      <p className="shrink-0 whitespace-nowrap text-xs text-dimmed-1">
        {t("library.mobile.results", { count: total, sort: sortLabel })}
      </p>
      {isOwner && !selectionMode && !reorderMode ? (
        <button
          type="button"
          onClick={() => setSelectionMode(true)}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          data-slot="library-mobile-select-mode"
        >
          <IconCircleCheck size={14} aria-hidden />
          {t("library.toolbar.select")}
        </button>
      ) : null}
    </div>
  );
}
