import { useState } from "react";
import { IconBookmarkPlus } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { LibraryFilterChip } from "#@/components/library/primitives/LibraryFilterChip";
import { LibrarySaveViewModal } from "#@/components/library/filters/LibrarySaveViewModal";
import { clearLibraryFilters } from "#@/components/library/state/libraryQuery";
import { useActiveLibraryChips } from "./useActiveLibraryChips";

export interface LibraryActiveFiltersProps {
  className?: string;
}

/**
 * W1 active filters row: one removable chip per group (search included), the
 * "Clear" link, the "<n> de <total>" counter and, for the owner, "Save view".
 * Removing a chip patches exactly that group and keeps every other filter.
 */
export function LibraryActiveFilters({ className }: LibraryActiveFiltersProps) {
  const { t } = useTranslation();
  const {
    ownerId,
    collectionId,
    query,
    patchQuery,
    setQuery,
    isOwner,
    librarySummary,
  } = useLibrary();
  const chips = useActiveLibraryChips();
  // Same infinite query key as the grid: this only reads the server total.
  const entriesQuery = useLibraryEntries({ ownerId, collectionId, query });
  const [saveOpened, setSaveOpened] = useState(false);

  if (chips.length === 0) return null;

  const clearAll = () => {
    setQuery(clearLibraryFilters({ ...query, search: "" }));
  };

  const filtered = entriesQuery.totalItems;
  const total = librarySummary?.total;

  return (
    <div
      className={cn("flex w-full flex-wrap items-center gap-2", className)}
      data-slot="library-active-filters"
    >
      {chips.map((chip) => (
        <LibraryFilterChip
          key={chip.key}
          label={chip.label}
          value={chip.value}
          onRemove={() => patchQuery(chip.clear)}
        />
      ))}
      <button
        type="button"
        onClick={clearAll}
        className="text-xs font-semibold text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
      >
        {t("library.chips.clear")}
      </button>
      <span className="flex-1" />
      {total != null && total > 0 ? (
        <span className="text-xs text-dimmed-1">
          {t("library.chips.count", { filtered, total })}
        </span>
      ) : null}
      {isOwner ? (
        <>
          <button
            type="button"
            onClick={() => setSaveOpened(true)}
            className="inline-flex shrink-0 items-center gap-1.5 px-1 text-xs font-semibold text-nav-text transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          >
            <IconBookmarkPlus size={14} aria-hidden />
            {t("library.chips.saveView")}
          </button>
          <LibrarySaveViewModal
            opened={saveOpened}
            onClose={() => setSaveOpened(false)}
            onSaved={() => setSaveOpened(false)}
          />
        </>
      ) : null}
    </div>
  );
}
