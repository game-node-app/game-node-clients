import { useEffect, useRef, useState } from "react";
import { useDisclosure } from "@mantine/hooks";
import {
  IconAdjustmentsHorizontal,
  IconArrowsSort,
  IconCategory,
  IconCheck,
  IconColumns,
  IconLayoutGrid,
  IconLayoutSidebar,
  IconList,
  IconSearch,
  IconUsers,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useOptionalCollectionReorder } from "#@/components/library/collection/LibraryCollectionReorderProvider";
import { LibraryToolbarButton } from "#@/components/library/primitives/LibraryToolbarButton";
import { LibraryFiltersPopover } from "#@/components/library/filters/LibraryFiltersPopover";
import { LibraryFiltersDrawer } from "#@/components/library/filters/LibraryFiltersDrawer";
import { countActiveLibraryFilters } from "#@/components/library/state/libraryQuery";
import {
  getDefaultLibrarySortDirection,
  getLibrarySortShortLabelKey,
  LIBRARY_GROUP_OPTIONS,
} from "#@/components/library/state/presets";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { LibrarySortMenu } from "./LibrarySortMenu";
import { LibraryGroupMenu } from "./LibraryGroupMenu";
import { LibraryDisplayPopover } from "./LibraryDisplayPopover";

const SEARCH_DEBOUNCE_MS = 300;

export interface LibraryToolbarProps {
  className?: string;
  /** Opens the collapsed sidebar (laptop tier and the desktop rail toggle). */
  onOpenSidebar?: () => void;
  /** Renders the toolbar's show-sidebar button. */
  showSidebarToggle?: boolean;
}

/**
 * W1/W2/W6 toolbar: search with the "/" shortcut, filters (popover on desktop,
 * drawer on tablet), sort, group, grid/table switch, display popover and the
 * owner "Select" / visitor "In common with you" actions.
 */
export function LibraryToolbar({
  className,
  onOpenSidebar,
  showSidebarToggle = false,
}: LibraryToolbarProps) {
  const { t } = useTranslation();
  const {
    ownerId,
    query,
    patchQuery,
    isOwner,
    viewerId,
    collectionId,
    selectionMode,
    setSelectionMode,
    reorderMode,
    setReorderMode,
    breakpoint,
  } = useLibrary();
  const reorder = useOptionalCollectionReorder();
  const profileQuery = useUserProfile(ownerId, { enabled: !isOwner });
  const isTablet = breakpoint === "tablet";
  const [filtersOpened, filters] = useDisclosure(false);
  const [displayOpened, display] = useDisclosure(false);
  const searchRef = useRef<HTMLInputElement>(null);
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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        target?.isContentEditable ||
        tag === "input" ||
        tag === "textarea" ||
        tag === "select"
      ) {
        return;
      }

      event.preventDefault();
      searchRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activeFilterCount = countActiveLibraryFilters(query);
  const sortLabel = t(
    getLibrarySortShortLabelKey(query.sort, query.dir) as never,
  );
  const activeGroupOption =
    query.group != null
      ? LIBRARY_GROUP_OPTIONS.find((option) => option.value === query.group)
      : undefined;
  const groupLabel = activeGroupOption
    ? t(activeGroupOption.labelKey as never)
    : t("library.toolbar.group");
  const filtersLabel = t("library.toolbar.filters");
  const filtersButton = (
    <LibraryToolbarButton
      icon={IconAdjustmentsHorizontal}
      label={filtersLabel}
      count={activeFilterCount > 0 ? activeFilterCount : undefined}
      countLabel={
        activeFilterCount > 0
          ? t("library.toolbar.filtersCount", { count: activeFilterCount })
          : undefined
      }
      chevron
      active={filtersOpened}
      onClick={filters.toggle}
      aria-label={
        activeFilterCount > 0
          ? t("library.toolbar.filtersCount", { count: activeFilterCount })
          : filtersLabel
      }
      aria-expanded={filtersOpened}
    >
      <span className="hidden @[52rem]:inline">{filtersLabel}</span>
    </LibraryToolbarButton>
  );

  return (
    // The toolbar is a query container: with the game panel open the content
    // column is narrow, so button labels collapse to icons instead of wrapping
    // onto a second line (W4).
    <div
      className={cn(
        "@container flex w-full flex-nowrap items-center gap-2",
        className,
      )}
    >
      {showSidebarToggle && onOpenSidebar ? (
        <LibraryToolbarButton
          icon={IconLayoutSidebar}
          iconOnly
          label={t("library.rail.expand")}
          onClick={onOpenSidebar}
        />
      ) : null}

      <div className="flex h-9 min-w-[4.5rem] flex-1 items-center gap-2 rounded-md border border-nav-border bg-nav-surface pl-3 pr-2.5">
        <IconSearch size={16} className="shrink-0 text-dimmed-1" aria-hidden />
        <input
          ref={searchRef}
          type="text"
          value={searchValue}
          onChange={(event) => setSearchValue(event.currentTarget.value)}
          placeholder={
            isOwner
              ? t("library.toolbar.searchPlaceholder")
              : t("library.toolbar.searchPlaceholderVisitor", {
                  username: profileQuery.data?.username ?? "…",
                })
          }
          aria-label={t("library.toolbar.searchAriaLabel")}
          className="min-w-0 flex-1 bg-transparent text-sm text-nav-text outline-none placeholder:text-dimmed-1"
          data-slot="library-search-input"
        />
        <kbd className="hidden h-[18px] shrink-0 items-center rounded-sm border border-nav-border bg-nav-raised px-1.5 text-[11px] font-medium text-nav-muted @[52rem]:inline-flex">
          {t("library.toolbar.searchShortcut")}
        </kbd>
      </div>

      {isTablet ? (
        filtersButton
      ) : (
        <LibraryFiltersPopover
          opened={filtersOpened}
          onClose={filters.close}
          onViewSaved={() => filters.close()}
        >
          {filtersButton}
        </LibraryFiltersPopover>
      )}

      <LibrarySortMenu
        sort={query.sort}
        direction={query.dir}
        inCollection={collectionId != null}
        onSelect={(sort) =>
          patchQuery({ sort, dir: getDefaultLibrarySortDirection(sort) })
        }
        onDirectionChange={(dir) => patchQuery({ dir })}
      >
        <LibraryToolbarButton
          icon={IconArrowsSort}
          label={sortLabel}
          chevron
          aria-label={sortLabel}
        >
          <span className="hidden @[52rem]:inline">{sortLabel}</span>
        </LibraryToolbarButton>
      </LibrarySortMenu>

      {collectionId == null ? (
        <LibraryGroupMenu
          group={query.group}
          onChange={(group) => patchQuery({ group })}
        >
          <LibraryToolbarButton
            icon={IconCategory}
            label={groupLabel}
            chevron
            active={query.group != null}
            aria-label={groupLabel}
          >
            <span className="hidden @[52rem]:inline">{groupLabel}</span>
          </LibraryToolbarButton>
        </LibraryGroupMenu>
      ) : null}

      <div
        role="group"
        aria-label={`${t("library.toolbar.layoutGrid")} / ${t("library.toolbar.layoutTable")}`}
        className="flex h-9 shrink-0 items-center gap-0.5 rounded-md border border-nav-border bg-nav-surface p-0.5"
      >
        {(
          [
            {
              value: "grid" as const,
              label: t("library.toolbar.layoutGrid"),
              icon: IconLayoutGrid,
            },
            {
              value: "table" as const,
              label: t("library.toolbar.layoutTable"),
              icon: IconList,
            },
          ] satisfies {
            value: "grid" | "table";
            label: string;
            icon: typeof IconLayoutGrid;
          }[]
        ).map((option) => {
          const selected = query.layout === option.value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-label={option.label}
              aria-pressed={selected}
              onClick={() => patchQuery({ layout: option.value })}
              className={cn(
                "flex h-[30px] w-8 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                selected
                  ? "bg-nav-raised text-nav-text"
                  : "text-nav-muted hover:text-nav-text",
              )}
            >
              <Icon size={16} aria-hidden />
            </button>
          );
        })}
      </div>

      <LibraryDisplayPopover opened={displayOpened} onClose={display.close}>
        <LibraryToolbarButton
          icon={IconColumns}
          iconOnly
          label={t("library.toolbar.display")}
          active={displayOpened}
          onClick={display.toggle}
          aria-expanded={displayOpened}
        />
      </LibraryDisplayPopover>

      {reorderMode && isOwner ? (
        <LibraryToolbarButton
          icon={IconCheck}
          label={
            reorder?.isSaving
              ? t("library.reorder.saving")
              : t("library.toolbar.doneReordering")
          }
          className="border-brand bg-brand text-brand-filled-text hover:bg-brand-4"
          disabled={reorder != null && (reorder.isLoading || reorder.isError)}
          onClick={() => {
            if (reorder != null) {
              reorder.save();
              return;
            }
            setReorderMode(false);
          }}
        />
      ) : isOwner ? (
        <LibraryToolbarButton
          icon={IconCheck}
          label={
            selectionMode
              ? t("library.toolbar.doneSelecting")
              : t("library.toolbar.select")
          }
          aria-label={
            selectionMode
              ? t("library.toolbar.doneSelecting")
              : t("library.toolbar.select")
          }
          accent={selectionMode}
          className={cn(!selectionMode && "bg-transparent")}
          onClick={() => setSelectionMode(!selectionMode)}
          aria-pressed={selectionMode}
        >
          <span className="hidden @[52rem]:inline">
            {selectionMode
              ? t("library.toolbar.doneSelecting")
              : t("library.toolbar.select")}
          </span>
        </LibraryToolbarButton>
      ) : viewerId != null ? (
        <LibraryToolbarButton
          icon={IconUsers}
          label={t("library.toolbar.common")}
          aria-label={t("library.toolbar.common")}
          active={query.inCommon}
          onClick={() => patchQuery({ inCommon: !query.inCommon })}
          aria-pressed={query.inCommon}
          className={cn(query.inCommon && "bg-nav-raised")}
        >
          <span className="hidden @[52rem]:inline">
            {t("library.toolbar.common")}
          </span>
        </LibraryToolbarButton>
      ) : null}

      {isTablet ? (
        <LibraryFiltersDrawer
          opened={filtersOpened}
          onClose={filters.close}
          onViewSaved={() => filters.close()}
        />
      ) : null}
    </div>
  );
}
