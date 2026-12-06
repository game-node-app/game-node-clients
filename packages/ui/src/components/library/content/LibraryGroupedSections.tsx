import { useEffect, useMemo, useRef, useState } from "react";
import { Skeleton } from "@mantine/core";
import { IconChevronDown } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { LibrarySummaryFacetCountDto } from "@repo/wrapper/server";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { useLibraryItems } from "#@/components/library/hooks/useLibraryItems";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import { useGamesResource } from "#@/components/game/hooks/useGamesResource";
import { LibraryCoverGrid } from "#@/components/library/content/LibraryCoverGrid";
import { LibraryList } from "#@/components/library/content/LibraryList";
import { LibraryTable } from "#@/components/library/content/LibraryTable";
import { LibraryErrorState } from "#@/components/library/primitives/LibraryErrorState";
import { LIBRARY_STATUS_TOKENS } from "#@/components/library/primitives/types";
import { getLibraryStatusLabelKey } from "#@/components/library/primitives/types";
import {
  LIBRARY_ENTRY_STATUSES,
  toLibrarySummaryFilters,
  type LibraryEntryStatus,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";
import type {
  LibraryCoverSize,
  LibraryDensity,
  LibraryGroupBy,
} from "#@/components/library/state/presets";
import type { LibrarySummaryFacet } from "#@/components/library/api/types";
import { cn } from "#@/util";

/** First page of each section; "Ver todos" opens the full filtered listing. */
const GROUP_SECTION_LIMIT = 12;

/**
 * Column geometry of `LibraryCoverGrid` (keep in sync with its auto-fill
 * template and gap classes): a section renders the covers that fit one row.
 */
const GROUP_COVER_MIN_WIDTH: Record<LibraryCoverSize, number> = {
  s: 140,
  m: 180,
  l: 220,
  xl: 280,
};

const GROUP_GRID_GAP_X: Record<LibraryDensity, number> = {
  comfortable: 14,
  compact: 10,
};

/** First paint/SSR fallback until the container width is measured. */
const GROUP_FALLBACK_COLUMNS = 5;

const GROUP_FACETS: Record<LibraryGroupBy, LibrarySummaryFacet> = {
  status: "statuses",
  platform: "platforms",
  releaseYear: "releaseYears",
  finishYear: "finishYears",
  genre: "genres",
  collection: "collections",
};

interface GroupSectionValue {
  /** Stable identity used as React key. */
  key: string;
  label: string;
  count: number;
  /** Optional 8px dot in the group colour (status). */
  dotClassName?: string;
  /** Filter the group value applies to the listing and to "Ver todos". */
  patch: Partial<LibraryQuery>;
}

/**
 * Number of covers that fit one row of the section grid: the stored mobile
 * column count, or the `auto-fill` result for the measured container width on
 * wider breakpoints (same min width and column gap as `LibraryCoverGrid`).
 */
function getGroupGridColumns({
  width,
  breakpoint,
  coverSize,
  density,
  mobileColumns,
}: {
  width: number;
  breakpoint: ReturnType<typeof useLibrary>["breakpoint"];
  coverSize: LibraryCoverSize;
  density: LibraryDensity;
  mobileColumns: number;
}): number {
  if (breakpoint === "mobile") return mobileColumns;
  if (width <= 0) return GROUP_FALLBACK_COLUMNS;

  const minWidth = GROUP_COVER_MIN_WIDTH[coverSize];
  const gap = GROUP_GRID_GAP_X[density];
  return Math.max(1, Math.floor((width + gap) / (minWidth + gap)));
}

/** Width of the section content container, observed while the section is open. */
function useSectionWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const measure = () => setWidth(node.getBoundingClientRect().width);
    // The container width is external layout state, not derived from props.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- measure after mount
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

/**
 * Grouped sections (design.md §1 content/, Figma W4): one section per value of
 * the active grouping, with the count from the filtered summary, a collapse
 * toggle, "Ver todos" (applies the value as a filter and clears the grouping)
 * and a first page loaded lazily when the section enters the viewport.
 */
export interface LibraryGroupedSectionsProps {
  className?: string;
}

export function LibraryGroupedSections({
  className,
}: LibraryGroupedSectionsProps) {
  const { query } = useLibrary();
  if (query.group == null) return null;

  return (
    <LibraryGroupedSectionsBody group={query.group} className={className} />
  );
}

function LibraryGroupedSectionsBody({
  group,
  className,
}: {
  group: LibraryGroupBy;
  className?: string;
}) {
  const { t } = useTranslation();
  const { ownerId, query, patchQuery } = useLibrary();

  const filters = useMemo(() => toLibrarySummaryFilters(query), [query]);
  const facets = useMemo(() => [GROUP_FACETS[group]], [group]);
  const summaryQuery = useLibrarySummary({
    ownerId,
    filters,
    facets,
  });

  const platformsQuery = useGamesResource("platforms");
  const genresQuery = useGamesResource("genres");
  const libraryQuery = useUserLibrary(ownerId);

  const values = useMemo<GroupSectionValue[]>(() => {
    const data = summaryQuery.data;
    if (!data) return [];

    const platformName = (id: number) =>
      platformsQuery.data?.find((platform) => platform.id === id)?.name ??
      String(id);
    const genreName = (id: number) =>
      genresQuery.data?.find((genre) => genre.id === id)?.name ?? String(id);
    const collectionName = (id: string) =>
      libraryQuery.data?.collections.find((collection) => collection.id === id)
        ?.name ?? id;

    switch (group) {
      case "status":
        return [...(data.statuses ?? [])]
          .sort(
            (a, b) =>
              LIBRARY_ENTRY_STATUSES.indexOf(a.value as LibraryEntryStatus) -
              LIBRARY_ENTRY_STATUSES.indexOf(b.value as LibraryEntryStatus),
          )
          .flatMap((facet) => toStatusSection(facet, t));
      case "platform":
        return facetSections(data.platforms, platformName, (id) => ({
          platformIds: [id],
        }));
      case "genre":
        return facetSections(data.genres, genreName, (id) => ({
          genreIds: [id],
        }));
      case "releaseYear":
        return yearSections(data.releaseYears, (year) => ({
          releaseYearFrom: year,
          releaseYearTo: year,
        }));
      case "finishYear":
        return yearSections(data.finishYears, (year) => ({
          finishYearFrom: year,
          finishYearTo: year,
        }));
      case "collection":
        return (data.collections ?? [])
          .filter((facet) => facet.count > 0)
          .map((facet) => ({
            key: `collection:${facet.collectionId}`,
            label: collectionName(facet.collectionId),
            count: facet.count,
            patch: { collectionIds: [facet.collectionId] },
          }));
      default:
        return [];
    }
  }, [
    group,
    summaryQuery.data,
    platformsQuery.data,
    genresQuery.data,
    libraryQuery.data,
    t,
  ]);

  function patch(patchValue: Partial<LibraryQuery>) {
    patchQuery({ ...patchValue, group: undefined });
  }

  if (summaryQuery.isLoading) {
    return (
      <div className={cn("flex w-full flex-col gap-6", className)}>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex flex-col gap-6">
            <Skeleton
              height={14}
              width="35%"
              radius={4}
              className="[&::after]:!bg-nav-raised"
            />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 5 }, (_, card) => (
                <Skeleton
                  key={card}
                  className="aspect-[3/4] w-full rounded-md [&::after]:!bg-nav-raised"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (summaryQuery.isError) {
    return (
      <LibraryErrorState
        onRetry={() => void summaryQuery.refetch()}
        className={className}
      />
    );
  }

  return (
    <div
      className={cn("flex w-full flex-col gap-6", className)}
      data-slot="library-grouped-sections"
      data-group={group}
    >
      {values.map((value) => (
        <LibraryGroupSection
          key={value.key}
          value={value}
          label={value.label}
          onViewAll={() => patch(value.patch)}
        />
      ))}
    </div>
  );
}

function toStatusSection(
  facet: LibrarySummaryFacetCountDto,
  translate: (key: ReturnType<typeof getLibraryStatusLabelKey>) => string,
): GroupSectionValue[] {
  const status = facet.value as LibraryEntryStatus;
  if (!facet.value || facet.count <= 0) return [];
  return [
    {
      key: `status:${status}`,
      label: translate(getLibraryStatusLabelKey(status)),
      count: facet.count,
      dotClassName: LIBRARY_STATUS_TOKENS[status]?.dot,
      patch: { status: [status] },
    },
  ];
}

function facetSections(
  facets: LibrarySummaryFacetCountDto[] | undefined,
  labelOf: (value: number) => string,
  patchOf: (value: number) => Partial<LibraryQuery>,
): GroupSectionValue[] {
  return (facets ?? [])
    .filter((facet) => facet.count > 0 && typeof facet.value === "number")
    .map((facet) => ({
      key: `value:${facet.value}`,
      label: labelOf(facet.value as number),
      count: facet.count,
      patch: patchOf(facet.value as number),
    }));
}

function yearSections(
  facets: LibrarySummaryFacetCountDto[] | undefined,
  patchOf: (year: number) => Partial<LibraryQuery>,
): GroupSectionValue[] {
  return (facets ?? [])
    .filter((facet) => facet.count > 0 && typeof facet.value === "number")
    .sort((a, b) => (b.value as number) - (a.value as number))
    .map((facet) => ({
      key: `year:${facet.value}`,
      label: String(facet.value),
      count: facet.count,
      patch: patchOf(facet.value as number),
    }));
}

function LibraryGroupSection({
  value,
  label,
  onViewAll,
}: {
  value: GroupSectionValue;
  label: string;
  onViewAll: () => void;
}) {
  const { t } = useTranslation();
  const { ownerId, collectionId, query, breakpoint, displayPrefs } =
    useLibrary();
  const [collapsed, setCollapsed] = useState(false);
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const { ref: contentRef, width: contentWidth } =
    useSectionWidth<HTMLDivElement>();

  const gridColumns = getGroupGridColumns({
    width: contentWidth,
    breakpoint,
    coverSize: displayPrefs.grid.coverSize,
    density: displayPrefs.grid.density,
    mobileColumns: displayPrefs.grid.mobileColumns,
  });

  useEffect(() => {
    if (visible) return;
    const node = sectionRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- jsdom has no IntersectionObserver; load eagerly
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (observed) => {
        if (!observed.some((entry) => entry.isIntersecting)) return;
        setVisible(true);
        observer.disconnect();
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const sectionQuery = useMemo<LibraryQuery>(
    () => ({ ...query, ...value.patch, group: undefined }),
    [query, value.patch],
  );

  const entriesQuery = useLibraryEntries({
    ownerId,
    collectionId,
    query: sectionQuery,
    limit: GROUP_SECTION_LIMIT,
    enabled: visible,
  });
  const { items } = useLibraryItems(entriesQuery.entries, ownerId);

  return (
    <section
      ref={sectionRef}
      className="flex w-full flex-col gap-6"
      data-slot="library-group-section"
      data-group-key={value.key}
      data-collapsed={collapsed || undefined}
    >
      <div className="flex h-4 w-full items-center gap-2">
        <button
          type="button"
          onClick={() => setCollapsed((current) => !current)}
          aria-expanded={!collapsed}
          aria-label={
            collapsed
              ? t("library.groups.expand", { label })
              : t("library.groups.collapse", { label })
          }
          className="flex size-4 shrink-0 items-center justify-center text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <IconChevronDown
            size={14}
            aria-hidden
            className={cn("transition-transform", collapsed && "-rotate-90")}
          />
        </button>
        {value.dotClassName ? (
          <span
            aria-hidden
            className={cn("size-2 shrink-0 rounded-full", value.dotClassName)}
          />
        ) : null}
        <p className="whitespace-nowrap text-sm font-semibold text-nav-text">
          {label}
        </p>
        <p className="text-xs text-dimmed-1">{value.count}</p>
        <div className="h-px flex-1 bg-nav-border" aria-hidden />
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-medium text-brand transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {t("library.groups.viewAll")}
        </button>
      </div>

      {collapsed ? null : (
        <div ref={contentRef} className="w-full">
          <SectionContent
            entriesQuery={entriesQuery}
            items={items}
            breakpoint={breakpoint}
            layout={query.layout}
            gridColumns={gridColumns}
            totalCount={value.count}
          />
        </div>
      )}
    </section>
  );
}

function SectionContent({
  entriesQuery,
  items,
  breakpoint,
  layout,
  gridColumns,
  totalCount,
}: {
  entriesQuery: ReturnType<typeof useLibraryEntries>;
  items: ReturnType<typeof useLibraryItems>["items"];
  breakpoint: ReturnType<typeof useLibrary>["breakpoint"];
  layout: LibraryQuery["layout"];
  /** Covers rendered by a grouped section in the grid layout (one row). */
  gridColumns: number;
  /** Full size of the section (the grid only renders its first row). */
  totalCount: number;
}) {
  const { t } = useTranslation();

  if (entriesQuery.isLoading) {
    return (
      <div className="flex w-full flex-col gap-2" role="status" aria-hidden>
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton
            key={index}
            height={12}
            width={`${70 - index * 12}%`}
            radius={4}
            className="[&::after]:!bg-nav-raised"
          />
        ))}
      </div>
    );
  }

  if (entriesQuery.isError) {
    return <LibraryErrorState onRetry={() => void entriesQuery.refetch()} />;
  }

  if (items.length === 0) {
    return <p className="text-sm text-dimmed-1">{t("library.groups.empty")}</p>;
  }

  if (layout === "grid") {
    // Figma W4: one row of covers per section; "Ver todos" opens the full list.
    return (
      <LibraryCoverGrid
        items={items.slice(0, gridColumns)}
        totalCount={totalCount}
      />
    );
  }

  if (breakpoint === "mobile") {
    return <LibraryList items={items} totalCount={totalCount} />;
  }

  return (
    <LibraryTable
      items={items}
      showHeader={false}
      showEndOfList={false}
      totalCount={totalCount}
    />
  );
}
