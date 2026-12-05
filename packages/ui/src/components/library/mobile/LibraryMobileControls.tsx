import { useEffect, useState } from "react";
import { useDisclosure } from "@mantine/hooks";
import {
  IconAdjustmentsHorizontal,
  IconArrowsSort,
  IconSearch,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { LibraryFiltersSheet } from "#@/components/library/filters/LibraryFiltersSheet";
import { countActiveLibraryFilters } from "#@/components/library/state/libraryQuery";
import { LibraryMobileSortSheet } from "./LibraryMobileSortSheet";

const SEARCH_DEBOUNCE_MS = 300;

const CONTROL_CLASS =
  "flex h-10 shrink-0 items-center justify-center rounded-[10px] border text-nav-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60";

export interface LibraryMobileControlsProps {
  className?: string;
}

/**
 * M1 controls row: library search (debounced URL write), the filters sheet
 * with its active count, the "Ordenar e exibir" sheet and, for visitors, the
 * "In common with you" toggle.
 */
export function LibraryMobileControls({
  className,
}: LibraryMobileControlsProps) {
  const { t } = useTranslation();
  const { query, patchQuery, isOwner, viewerId } = useLibrary();
  const [filtersOpened, filters] = useDisclosure(false);
  const [sortOpened, sort] = useDisclosure(false);
  const [searchValue, setSearchValue] = useState(query.search);

  // The URL is the source of truth: back/forward and saved views update the input.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mirror the URL query into the input
    setSearchValue(query.search);
  }, [query.search]);

  // Debounced write; the listing and URL only change after the pause.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (searchValue.trim() !== query.search.trim()) {
        patchQuery({ search: searchValue });
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [patchQuery, query.search, searchValue]);

  const activeFilterCount = countActiveLibraryFilters(query);

  const filtersLabel =
    activeFilterCount > 0
      ? t("library.toolbar.filtersCount", { count: activeFilterCount })
      : t("library.mobile.filters");

  return (
    <>
      <div
        className={cn("flex w-full items-center gap-2", className)}
        data-slot="library-mobile-controls"
      >
        <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-nav-border bg-nav-surface pl-3 pr-2">
          <IconSearch
            size={16}
            aria-hidden
            className="shrink-0 text-dimmed-1"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.currentTarget.value)}
            placeholder={t("library.mobile.searchPlaceholder")}
            aria-label={t("library.search.label")}
            maxLength={256}
            className="min-w-0 flex-1 bg-transparent text-sm text-nav-text outline-none placeholder:text-dimmed-1 [&::-webkit-search-cancel-button]:hidden"
            data-slot="library-mobile-search-input"
          />
          {searchValue.length > 0 ? (
            <button
              type="button"
              aria-label={t("library.search.clear")}
              onClick={() => {
                setSearchValue("");
                patchQuery({ search: "" });
              }}
              className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-dimmed-1 transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
            >
              <IconX size={14} aria-hidden />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          aria-label={filtersLabel}
          aria-expanded={filtersOpened}
          onClick={filters.open}
          className={cn(
            CONTROL_CLASS,
            activeFilterCount > 0
              ? "gap-1.5 border-brand bg-brand/[0.12] px-3 text-brand"
              : "w-10 border-nav-border bg-nav-surface hover:bg-nav-raised",
          )}
          data-slot="library-mobile-filters-button"
          data-active={activeFilterCount > 0 || undefined}
        >
          <IconAdjustmentsHorizontal size={16} aria-hidden />
          {activeFilterCount > 0 ? (
            <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-brand-filled-text">
              {activeFilterCount}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          aria-label={t("library.mobile.sortAndDisplay")}
          aria-expanded={sortOpened}
          onClick={sort.open}
          className={cn(
            CONTROL_CLASS,
            "w-10 border-nav-border bg-nav-surface hover:bg-nav-raised",
          )}
          data-slot="library-mobile-sort-button"
        >
          <IconArrowsSort size={16} aria-hidden />
        </button>

        {!isOwner && viewerId != null ? (
          <button
            type="button"
            aria-label={t("library.toolbar.common")}
            aria-pressed={query.inCommon}
            onClick={() => patchQuery({ inCommon: !query.inCommon })}
            className={cn(
              CONTROL_CLASS,
              query.inCommon
                ? "w-10 border-brand bg-brand/[0.12] text-brand"
                : "w-10 border-nav-border bg-nav-surface hover:bg-nav-raised",
            )}
            data-slot="library-mobile-common-button"
          >
            <IconUsers size={16} aria-hidden />
          </button>
        ) : null}
      </div>

      <LibraryFiltersSheet opened={filtersOpened} onClose={filters.close} />
      <LibraryMobileSortSheet opened={sortOpened} onClose={sort.close} />
    </>
  );
}
