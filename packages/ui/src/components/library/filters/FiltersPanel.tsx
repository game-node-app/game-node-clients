import { useCallback, useState, type ReactNode } from "react";
import dayjs from "dayjs";
import { IconChevronRight, IconX } from "@tabler/icons-react";
import type { TFunction } from "i18next";
import type { LibraryView } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { LIBRARY_CONTENT_TYPE_GROUPS } from "#@/components/library/state/contentTypes";
import { LIBRARY_ADDED_PRESETS } from "#@/components/library/state/presets";
import type {
  LibraryQuery,
  LibraryVisibility,
} from "#@/components/library/state/libraryQuery";
import { cn } from "#@/util";
import { getContentTypeSelection } from "./filterDraft";
import { AddedFilterGroup } from "./groups/AddedFilterGroup";
import { CollectionsFilterGroup } from "./groups/CollectionsFilterGroup";
import { ContentTypeFilterGroup } from "./groups/ContentTypeFilterGroup";
import { GenreFilterGroup } from "./groups/GenreFilterGroup";
import { LibraryFlagsFilterGroup } from "./groups/LibraryFlagsFilterGroup";
import { PlatformsFilterGroup } from "./groups/PlatformsFilterGroup";
import { PlaytimeFilterGroup } from "./groups/PlaytimeFilterGroup";
import { RatingFilterGroup } from "./groups/RatingFilterGroup";
import { StatusFilterGroup } from "./groups/StatusFilterGroup";
import { VisibilityFilterGroup } from "./groups/VisibilityFilterGroup";
import { YearRangeFilterGroup } from "./groups/YearRangeFilterGroup";
import {
  useFilterGroupSearch,
  type LibraryFilterGroupKey,
} from "./useFilterGroupSearch";
import { useLibraryFilterDraft } from "./useLibraryFilterDraft";
import { useLibraryFilterSourceData } from "./useLibraryFilterSourceData";
import { FiltersFooter } from "./FiltersFooter";
import { FiltersMatchToggle } from "./FiltersMatchToggle";
import { FiltersSearchInput } from "./FiltersSearchInput";
import { LibrarySaveViewModal } from "./LibrarySaveViewModal";

export type FiltersPanelVariant = "popover" | "drawer" | "sheet";

export interface FiltersPanelProps {
  variant: FiltersPanelVariant;
  /** The panel resets its draft every time it opens. */
  opened: boolean;
  onClose: () => void;
  onViewSaved?: (view: LibraryView) => void;
  /**
   * Containers that render the save-view dialog themselves (the popover keeps
   * it outside its dropdown) receive the draft to save here. Omitted = the
   * panel renders the dialog.
   */
  onSaveView?: (query: LibraryQuery) => void;
  /**
   * Containers must not close (outside click, Escape) while the panel's own
   * save-view dialog is open. They receive its state through this.
   */
  onNestedModalOpenChange?: (opened: boolean) => void;
  className?: string;
  /** Popover width measured from the content column (W3: 880 px). */
  width?: number;
  /** Popover max height so the footer stays inside the viewport. */
  maxHeight?: number;
}

/**
 * The shared body of the three filter surfaces: draft query, every filter
 * group, "Buscar filtro", the live preview and the footer actions. The
 * popover renders three columns (W3), the drawer one, and the mobile sheet
 * the M2 chips + expandable list card.
 */
export function FiltersPanel({
  variant,
  opened,
  onClose,
  onViewSaved,
  onSaveView,
  onNestedModalOpenChange,
  className,
  width,
  maxHeight,
}: FiltersPanelProps) {
  const { t } = useTranslation();
  const { scope } = useLibrary();
  const draft = useLibraryFilterDraft({ opened });
  const source = useLibraryFilterSourceData();
  const isFilterVisible = useFilterGroupSearch(source);
  const [search, setSearch] = useState("");
  const [saveViewOpened, setSaveViewOpened] = useState(false);
  const [expandedSheetRow, setExpandedSheetRow] = useState<string | null>(null);

  const filtered = draft.previewTotal ?? draft.baseTotal ?? 0;
  const total = draft.baseTotal ?? draft.previewTotal ?? 0;
  const isCollectionScope = scope === "collection";
  const showCollectionGroup = !isCollectionScope;

  const visible = useCallback(
    (key: LibraryFilterGroupKey) => isFilterVisible(key, search),
    [isFilterVisible, search],
  );

  const handleApply = () => {
    draft.apply();
    onClose();
  };

  const openSaveView = () => {
    if (onSaveView) {
      onSaveView(draft.draft);
      return;
    }
    setSaveViewOpened(true);
    onNestedModalOpenChange?.(true);
  };

  const closeSaveView = () => {
    setSaveViewOpened(false);
    onNestedModalOpenChange?.(false);
  };

  const handleViewSaved = (view: LibraryView) => {
    closeSaveView();
    onViewSaved?.(view);
    onClose();
  };

  const commonGroupProps = {
    value: draft.draft,
    onPatch: draft.patchDraft,
    source,
  };

  const saveViewModal = onSaveView ? null : (
    <LibrarySaveViewModal
      opened={saveViewOpened}
      onClose={closeSaveView}
      query={draft.draft}
      onSaved={handleViewSaved}
    />
  );

  if (variant === "sheet") {
    return (
      <>
        <div
          data-slot="library-filters-panel"
          data-variant="sheet"
          className={cn(
            "flex h-full min-h-0 flex-col bg-nav-surface text-nav-text",
            className,
          )}
        >
          <div className="flex w-full justify-center pb-1 pt-2">
            <span className="h-1 w-9 rounded-full bg-line-strong" aria-hidden />
          </div>
          <div className="flex w-full flex-col gap-3 px-4 pb-3 pt-1">
            <div className="flex w-full items-center gap-3">
              <h2 className="min-w-0 flex-1 text-base font-semibold">
                {t("library.filters.title")}
              </h2>
              <button
                type="button"
                onClick={draft.clearAll}
                disabled={draft.activeFilterCount === 0}
                className="text-sm font-medium text-brand transition-colors hover:text-brand-4 disabled:cursor-default disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
                data-slot="library-filters-clear"
              >
                {t("library.filters.footer.clearWithCount", {
                  count: draft.activeFilterCount,
                })}
              </button>
            </div>
            <FiltersMatchToggle
              value={draft.draft.match}
              onChange={(match) => draft.patchDraft({ match })}
              className="w-full"
            />
          </div>
          <div className="h-px w-full bg-nav-border" />
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
            <SheetSection
              label={t("library.filters.groups.status")}
              hint={t("library.filters.status.multiple")}
            >
              <StatusFilterGroup
                {...commonGroupProps}
                mobile
                showHeader={false}
              />
            </SheetSection>
            <SheetSection label={t("library.filters.groups.platforms")}>
              <PlatformsFilterGroup
                {...commonGroupProps}
                mobile
                showHeader={false}
              />
            </SheetSection>
            <SheetSection label={t("library.filters.groups.rating")}>
              <RatingFilterGroup
                {...commonGroupProps}
                mobile
                showHeader={false}
              />
            </SheetSection>
            <SheetSection label={t("library.filters.groups.playtime")}>
              <PlaytimeFilterGroup
                {...commonGroupProps}
                mobile
                showHeader={false}
              />
            </SheetSection>

            <div className="flex flex-col overflow-hidden rounded-xl border border-nav-border bg-nav-canvas">
              <SheetFilterRow
                label={t("library.filters.groups.genre")}
                value={getSelectedNames(
                  draft.draft.genreIds,
                  source.genres,
                  t("library.filters.any"),
                )}
                open={expandedSheetRow === "genre"}
                onToggle={() =>
                  setExpandedSheetRow((previous) =>
                    previous === "genre" ? null : "genre",
                  )
                }
              >
                <GenreFilterGroup
                  {...commonGroupProps}
                  mobile
                  showHeader={false}
                />
              </SheetFilterRow>
              <SheetFilterRow
                label={t("library.filters.groups.contentType")}
                value={getContentTypeValue(draft.draft.types, t)}
                open={expandedSheetRow === "contentType"}
                onToggle={() =>
                  setExpandedSheetRow((previous) =>
                    previous === "contentType" ? null : "contentType",
                  )
                }
              >
                <ContentTypeFilterGroup
                  {...commonGroupProps}
                  mobile
                  showHeader={false}
                />
              </SheetFilterRow>
              <SheetFilterRow
                label={t("library.filters.groups.releaseYear")}
                value={formatYearRange(
                  draft.draft.releaseYearFrom,
                  draft.draft.releaseYearTo,
                  t("library.filters.any"),
                  t("library.filters.releaseYear.from"),
                  t("library.filters.releaseYear.to"),
                )}
                open={expandedSheetRow === "releaseYear"}
                onToggle={() =>
                  setExpandedSheetRow((previous) =>
                    previous === "releaseYear" ? null : "releaseYear",
                  )
                }
              >
                <YearRangeFilterGroup
                  {...commonGroupProps}
                  showHeader={false}
                />
              </SheetFilterRow>
              <SheetFilterRow
                label={t("library.filters.groups.added")}
                value={getAddedValue(draft.draft, t)}
                open={expandedSheetRow === "added"}
                onToggle={() =>
                  setExpandedSheetRow((previous) =>
                    previous === "added" ? null : "added",
                  )
                }
              >
                <AddedFilterGroup
                  {...commonGroupProps}
                  mobile
                  showHeader={false}
                />
              </SheetFilterRow>
              {showCollectionGroup ? (
                <SheetFilterRow
                  label={t("library.filters.groups.collections")}
                  value={getCollectionsValue(
                    draft.draft.collectionIds.length,
                    draft.draft.notInCollection,
                    t,
                  )}
                  open={expandedSheetRow === "collections"}
                  onToggle={() =>
                    setExpandedSheetRow((previous) =>
                      previous === "collections" ? null : "collections",
                    )
                  }
                >
                  <CollectionsFilterGroup
                    {...commonGroupProps}
                    showHeader={false}
                  />
                </SheetFilterRow>
              ) : null}
              {source.isOwner ? (
                <SheetFilterRow
                  label={t("library.filters.groups.visibility")}
                  value={getVisibilityValue(draft.draft.visibility, t)}
                  open={expandedSheetRow === "visibility"}
                  onToggle={() =>
                    setExpandedSheetRow((previous) =>
                      previous === "visibility" ? null : "visibility",
                    )
                  }
                >
                  <VisibilityFilterGroup
                    {...commonGroupProps}
                    mobile
                    showHeader={false}
                  />
                </SheetFilterRow>
              ) : null}
            </div>

            <LibraryFlagsFilterGroup {...commonGroupProps} showHeader={false} />
          </div>
          <FiltersFooter
            variant="sheet"
            filtered={filtered}
            total={total}
            onClear={draft.clearAll}
            onSaveView={openSaveView}
            onApply={handleApply}
          />
        </div>
        {saveViewModal}
      </>
    );
  }

  const isPopover = variant === "popover";
  const visibleGroupCount = (
    [
      "status",
      "platforms",
      "library",
      "rating",
      "playtime",
      "releaseYear",
      "added",
      "genre",
      "contentType",
      ...(showCollectionGroup ? (["collections"] as const) : []),
      ...(source.isOwner ? (["visibility"] as const) : []),
    ] as LibraryFilterGroupKey[]
  ).filter(visible).length;

  const header = (
    <div
      className={cn(
        "flex w-full shrink-0 items-start gap-3 px-5 pb-3 pt-4",
        isPopover ? "flex-row" : "flex-col",
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-base font-semibold text-nav-text">
            {t("library.filters.title")}
          </h2>
          <p className="text-xs text-nav-muted">
            {t("library.filters.description")}
          </p>
        </div>
        {!isPopover ? (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("library.filters.close")}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          >
            <IconX size={16} aria-hidden />
          </button>
        ) : null}
      </div>
      <div
        className={cn(
          "flex w-full items-center gap-2",
          isPopover && "w-auto shrink-0",
        )}
      >
        <FiltersMatchToggle
          value={draft.draft.match}
          onChange={(match) => draft.patchDraft({ match })}
        />
        <FiltersSearchInput
          value={search}
          onChange={setSearch}
          className={isPopover ? "w-[200px]" : "min-w-0 flex-1"}
        />
        {isPopover ? (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("library.filters.close")}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          >
            <IconX size={16} aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  );

  const sections: ReactNode = isPopover ? (
    <div className="grid w-full grid-cols-3 divide-x divide-nav-border">
      <div className="flex flex-col gap-5 px-5 pb-5 pt-4">
        {visible("status") ? <StatusFilterGroup {...commonGroupProps} /> : null}
        {visible("platforms") ? (
          <PlatformsFilterGroup {...commonGroupProps} />
        ) : null}
        {visible("library") ? (
          <LibraryFlagsFilterGroup {...commonGroupProps} />
        ) : null}
      </div>
      <div className="flex flex-col gap-5 px-5 pb-5 pt-4">
        {visible("rating") ? <RatingFilterGroup {...commonGroupProps} /> : null}
        {visible("playtime") ? (
          <PlaytimeFilterGroup {...commonGroupProps} />
        ) : null}
        {visible("releaseYear") ? (
          <YearRangeFilterGroup {...commonGroupProps} />
        ) : null}
        {visible("added") ? <AddedFilterGroup {...commonGroupProps} /> : null}
      </div>
      <div className="flex flex-col gap-5 px-5 pb-5 pt-4">
        {visible("genre") ? <GenreFilterGroup {...commonGroupProps} /> : null}
        {visible("contentType") ? (
          <ContentTypeFilterGroup {...commonGroupProps} />
        ) : null}
        {showCollectionGroup && visible("collections") ? (
          <CollectionsFilterGroup {...commonGroupProps} />
        ) : null}
        {source.isOwner && visible("visibility") ? (
          <VisibilityFilterGroup {...commonGroupProps} />
        ) : null}
      </div>
    </div>
  ) : (
    <div className="flex w-full flex-col gap-5 px-4 pb-5 pt-4">
      {visible("status") ? <StatusFilterGroup {...commonGroupProps} /> : null}
      {visible("platforms") ? (
        <PlatformsFilterGroup {...commonGroupProps} />
      ) : null}
      {visible("library") ? (
        <LibraryFlagsFilterGroup {...commonGroupProps} />
      ) : null}
      {visible("rating") ? <RatingFilterGroup {...commonGroupProps} /> : null}
      {visible("playtime") ? (
        <PlaytimeFilterGroup {...commonGroupProps} />
      ) : null}
      {visible("releaseYear") ? (
        <YearRangeFilterGroup {...commonGroupProps} />
      ) : null}
      {visible("added") ? <AddedFilterGroup {...commonGroupProps} /> : null}
      {visible("genre") ? <GenreFilterGroup {...commonGroupProps} /> : null}
      {visible("contentType") ? (
        <ContentTypeFilterGroup {...commonGroupProps} />
      ) : null}
      {showCollectionGroup && visible("collections") ? (
        <CollectionsFilterGroup {...commonGroupProps} />
      ) : null}
      {source.isOwner && visible("visibility") ? (
        <VisibilityFilterGroup {...commonGroupProps} />
      ) : null}
    </div>
  );

  return (
    <>
      <div
        data-slot="library-filters-panel"
        data-variant={variant}
        style={isPopover ? { width, maxHeight } : undefined}
        className={cn(
          "flex min-h-0 w-full flex-col overflow-hidden border border-line-strong bg-nav-raised text-nav-text shadow-2xl",
          isPopover
            ? "w-[880px] max-w-[calc(100vw-32px)] rounded-2xl"
            : "h-full rounded-l-2xl",
          className,
        )}
      >
        {header}
        <div className="h-px w-full shrink-0 bg-nav-border" />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {visibleGroupCount === 0 ? (
            <p className="px-5 py-8 text-sm text-nav-muted">
              {t("library.filters.searchEmpty")}
            </p>
          ) : (
            sections
          )}
        </div>
        <div className="h-px w-full shrink-0 bg-nav-border" />
        <FiltersFooter
          variant={isPopover ? "panel" : "drawer"}
          filtered={filtered}
          total={total}
          onClear={draft.clearAll}
          onSaveView={openSaveView}
          onApply={handleApply}
        />
      </div>
      {saveViewModal}
    </>
  );
}

function SheetSection({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex w-full flex-col gap-2.5">
      <div className="flex w-full items-center gap-2">
        <h3 className="min-w-0 flex-1 text-sm font-semibold text-nav-text">
          {label}
        </h3>
        {hint ? <span className="text-xs text-dimmed-1">{hint}</span> : null}
      </div>
      {children}
    </section>
  );
}

function SheetFilterRow({
  label,
  value,
  open,
  onToggle,
  children,
}: {
  label: string;
  value: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="border-b border-nav-border last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3.5 py-3 text-left transition-colors hover:bg-nav-surface/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus/60"
      >
        <span className="min-w-0 flex-1 text-sm text-nav-text">{label}</span>
        <span className="max-w-[45%] truncate text-xs text-dimmed-1">
          {value}
        </span>
        <IconChevronRight
          size={14}
          aria-hidden
          className={cn(
            "shrink-0 text-dimmed-1 transition-transform",
            open && "rotate-90",
          )}
        />
      </button>
      {open ? <div className="px-3.5 pb-3">{children}</div> : null}
    </div>
  );
}

function getSelectedNames<T extends { id: number; name: string }>(
  ids: number[],
  options: T[],
  fallback: string,
): string {
  const names = ids
    .map((id) => options.find((option) => option.id === id)?.name)
    .filter((name): name is string => name != null);
  return names.length > 0 ? names.join(", ") : fallback;
}

function getContentTypeValue(
  types: LibraryQuery["types"],
  t: TFunction,
): string {
  return getContentTypeSelection({ types })
    .map(
      (value) =>
        LIBRARY_CONTENT_TYPE_GROUPS.find((group) => group.value === value)
          ?.labelKey,
    )
    .filter((key): key is string => key != null)
    .map((key) => t(key as never))
    .join(", ");
}

function formatYearRange(
  from: number | undefined,
  to: number | undefined,
  fallback: string,
  fromLabel: string,
  toLabel: string,
): string {
  if (from != null && to != null) return `${from}–${to}`;
  if (from != null) return `${fromLabel} ${from}`;
  if (to != null) return `${toLabel} ${to}`;
  return fallback;
}

function getAddedValue(
  query: Pick<LibraryQuery, "added" | "addedFrom" | "addedTo">,
  t: TFunction,
): string {
  if (query.added == null) return t("library.filters.any");
  if (query.added === "custom") {
    if (query.addedFrom && query.addedTo) {
      return `${dayjs(query.addedFrom).format("DD/MM/YYYY")} – ${dayjs(
        query.addedTo,
      ).format("DD/MM/YYYY")}`;
    }
    if (query.addedFrom) {
      return `≥ ${dayjs(query.addedFrom).format("DD/MM/YYYY")}`;
    }
    if (query.addedTo) {
      return `≤ ${dayjs(query.addedTo).format("DD/MM/YYYY")}`;
    }
    return t("library.filters.added.custom");
  }
  const preset = LIBRARY_ADDED_PRESETS.find(
    (candidate) => candidate.value === query.added,
  );
  return preset ? t(preset.labelKey as never) : t("library.filters.any");
}

function getCollectionsValue(
  selectedCount: number,
  notInCollection: boolean,
  t: TFunction,
): string {
  const parts: string[] = [];
  if (selectedCount > 0) {
    parts.push(
      t("library.filters.collections.selected", { count: selectedCount }),
    );
  }
  if (notInCollection) {
    parts.push(t("library.filters.collections.notInCollection"));
  }
  return parts.length > 0 ? parts.join(" · ") : t("library.filters.any");
}

function getVisibilityValue(values: LibraryVisibility[], t: TFunction): string {
  if (values.length === 0) return t("library.filters.visibility.all");
  return values
    .map((visibility) => t(`library.filters.visibility.${visibility}` as never))
    .join(", ");
}
