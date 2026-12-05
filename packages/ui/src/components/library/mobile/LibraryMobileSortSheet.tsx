import { useEffect, useState, type ComponentType } from "react";
import { Switch } from "@mantine/core";
import {
  IconArrowsSort,
  IconCalendar,
  IconCalendarEvent,
  IconCheck,
  IconChevronRight,
  IconClock,
  IconHistory,
  IconLayoutGrid,
  IconList,
  IconSortAscendingLetters,
  IconStarFilled,
  type IconProps,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn, Modal } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import {
  getDefaultLibrarySortDirection,
  LIBRARY_GROUP_OPTIONS,
  LIBRARY_SORT_OPTIONS,
  type LibraryGroupBy,
  type LibrarySortDirection,
  type LibrarySortKey,
} from "#@/components/library/state/presets";

const SORT_ICONS: Record<LibrarySortKey, ComponentType<IconProps>> = {
  addedDate: IconCalendar,
  lastActivity: IconHistory,
  releaseDate: IconCalendarEvent,
  title: IconSortAscendingLetters,
  rating: IconStarFilled,
  playtime: IconClock,
  userCustom: IconArrowsSort,
};

/** M3 uses the short "Lançamento" / "Release" label for the release date. */
const MOBILE_SORT_LABEL_KEYS: Partial<Record<LibrarySortKey, string>> = {
  releaseDate: "library.mobile.sortRelease",
};

/** The two direction labels of a sort key (dates use "newest/oldest"). */
function getDirectionLabelKeys(sort: LibrarySortKey): {
  asc: string;
  desc: string;
} {
  switch (sort) {
    case "title":
      return {
        asc: "library.sort.short.titleAsc",
        desc: "library.sort.short.titleDesc",
      };
    case "rating":
      return {
        asc: "library.sort.short.ratingAsc",
        desc: "library.sort.short.ratingDesc",
      };
    case "playtime":
      return {
        asc: "library.sort.short.playtimeAsc",
        desc: "library.sort.short.playtimeDesc",
      };
    case "userCustom":
      return {
        asc: "library.sort.short.userCustomAsc",
        desc: "library.sort.short.userCustomDesc",
      };
    default:
      return {
        asc: "library.mobile.directionOldest",
        desc: "library.mobile.directionNewest",
      };
  }
}

const SECTION_LABEL_CLASS =
  "text-[10px] font-semibold uppercase tracking-wide text-dimmed-1";

const CARD_CLASS =
  "overflow-clip rounded-xl border border-nav-border bg-nav-canvas";

const GRID_COLUMNS = [2, 3, 4] as const;

export interface LibraryMobileSortSheetProps {
  opened: boolean;
  onClose: () => void;
}

/**
 * M3 "Ordenar e exibir" bottom sheet: sort criteria (applied immediately),
 * direction, grid/list layout, grid columns, grouping and the two cover
 * switches bound to the device display preferences.
 */
export function LibraryMobileSortSheet({
  opened,
  onClose,
}: LibraryMobileSortSheetProps) {
  const { t } = useTranslation();
  const { query, patchQuery, collectionId, displayPrefs } = useLibrary();
  const [groupExpanded, setGroupExpanded] = useState(false);
  const directionKeys = getDirectionLabelKeys(query.sort);

  // Reopening always starts with the group picker collapsed.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the picker when the sheet opens
    if (!opened) setGroupExpanded(false);
  }, [opened]);

  const sortOptions = LIBRARY_SORT_OPTIONS.filter(
    (option) => !option.collectionOnly || collectionId != null,
  );

  const selectSort = (sort: LibrarySortKey) => {
    patchQuery({ sort, dir: getDefaultLibrarySortDirection(sort) });
  };

  const setDirection = (dir: LibrarySortDirection) => {
    patchQuery({ dir });
  };

  const selectGroup = (group: LibraryGroupBy | undefined) => {
    patchQuery({ group });
    setGroupExpanded(false);
  };

  const showTitleAndPlatform =
    displayPrefs.grid.cover.title &&
    displayPrefs.grid.cover.platformAndPlaytime;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      breakpoints={[0.9, 1]}
      initialBreakpoint={0.9}
      expandToScroll={false}
      styles={{
        inner: { padding: 0, alignItems: "flex-end" },
        content: {
          maxHeight: "88dvh",
          borderRadius: "20px 20px 0 0",
          background: "var(--gn-nav-surface)",
        },
        body: { padding: 0 },
      }}
    >
      <div
        className="flex min-h-full w-full flex-col bg-nav-surface text-nav-text"
        data-slot="library-mobile-sort-sheet"
      >
        <div className="flex w-full justify-center pb-1 pt-2" aria-hidden>
          <span className="h-1 w-9 rounded-full bg-line-strong" />
        </div>

        <div className="flex max-h-[calc(88dvh-1.5rem)] flex-col gap-[18px] overflow-y-auto px-4 pb-7 pt-2">
          <section className="flex w-full flex-col gap-2">
            <p className={SECTION_LABEL_CLASS}>
              {t("library.mobile.sortSection")}
            </p>

            <div
              className={CARD_CLASS}
              role="radiogroup"
              aria-label={t("library.mobile.sortSection")}
            >
              {sortOptions.map((option) => {
                const Icon = SORT_ICONS[option.value];
                const selected = option.value === query.sort;
                const labelKey =
                  MOBILE_SORT_LABEL_KEYS[option.value] ?? option.labelKey;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => selectSort(option.value)}
                    className={cn(
                      "flex w-full items-center gap-2.5 border-b border-nav-border px-3.5 py-3 text-left text-sm transition-colors last:border-b-0 hover:bg-nav-raised/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                      selected ? "font-medium text-brand" : "text-nav-text",
                    )}
                    data-slot="library-mobile-sort-option"
                    data-selected={selected || undefined}
                  >
                    <Icon
                      size={16}
                      aria-hidden
                      className={cn(
                        "shrink-0",
                        selected ? "text-brand" : "text-nav-muted",
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {t(labelKey as never)}
                    </span>
                    {selected ? (
                      <IconCheck size={16} aria-hidden className="shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label={t("library.mobile.directionSection")}
              className="flex w-full gap-0.5 rounded-[10px] border border-nav-border bg-nav-canvas p-[3px]"
            >
              {(
                [
                  { value: "desc" as const, labelKey: directionKeys.desc },
                  { value: "asc" as const, labelKey: directionKeys.asc },
                ] satisfies {
                  value: LibrarySortDirection;
                  labelKey: string;
                }[]
              ).map((option) => {
                const selected = query.dir === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDirection(option.value)}
                    className={cn(
                      "min-w-0 flex-1 rounded-lg px-1 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                      selected
                        ? "bg-nav-raised text-nav-text"
                        : "text-dimmed-1 hover:text-nav-text",
                    )}
                  >
                    <span className="block truncate">
                      {t(option.labelKey as never)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="flex w-full flex-col gap-2">
            <p className={SECTION_LABEL_CLASS}>
              {t("library.mobile.displaySection")}
            </p>

            <div className="flex w-full gap-2">
              {(
                [
                  {
                    value: "grid" as const,
                    labelKey: "library.mobile.grid",
                    icon: IconLayoutGrid,
                  },
                  {
                    value: "table" as const,
                    labelKey: "library.mobile.list",
                    icon: IconList,
                  },
                ] satisfies {
                  value: "grid" | "table";
                  labelKey: string;
                  icon: ComponentType<IconProps>;
                }[]
              ).map((option) => {
                const selected = query.layout === option.value;
                const Icon = option.icon;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => patchQuery({ layout: option.value })}
                    className={cn(
                      "flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                      selected
                        ? "border-brand bg-brand/[0.12] text-brand"
                        : "border-nav-border bg-nav-canvas text-nav-text hover:bg-nav-raised",
                    )}
                  >
                    <Icon size={18} aria-hidden />
                    <span className="truncate">
                      {t(option.labelKey as never)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex w-full items-center gap-2">
              <p className="min-w-0 flex-1 text-sm text-nav-text">
                {t("library.mobile.columnsOnGrid")}
              </p>
              <div
                role="group"
                aria-label={t("library.mobile.columnsOnGrid")}
                className="flex gap-0.5 rounded-[10px] border border-nav-border bg-nav-canvas p-[3px]"
              >
                {GRID_COLUMNS.map((columns) => {
                  const selected = displayPrefs.grid.mobileColumns === columns;

                  return (
                    <button
                      key={columns}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        displayPrefs.patchGridPrefs({ mobileColumns: columns })
                      }
                      className={cn(
                        "flex h-7 w-10 items-center justify-center rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                        selected
                          ? "bg-nav-raised text-nav-text"
                          : "text-dimmed-1 hover:text-nav-text",
                      )}
                    >
                      {columns}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex w-full flex-col">
              <button
                type="button"
                aria-expanded={groupExpanded}
                onClick={() => setGroupExpanded((expanded) => !expanded)}
                className="flex w-full items-center gap-2 py-1 text-left"
              >
                <p className="min-w-0 flex-1 text-sm text-nav-text">
                  {t("library.mobile.groupBy")}
                </p>
                <p className="max-w-[55%] truncate text-sm text-dimmed-1">
                  {query.group == null
                    ? t("library.mobile.groupNone")
                    : t(`library.group.keys.${query.group}` as never)}
                </p>
                <IconChevronRight
                  size={14}
                  aria-hidden
                  className={cn(
                    "shrink-0 text-dimmed-1 transition-transform",
                    groupExpanded && "rotate-90",
                  )}
                />
              </button>

              {groupExpanded ? (
                <div
                  className={cn(CARD_CLASS, "mt-2")}
                  data-slot="library-mobile-group-options"
                >
                  <GroupOptionRow
                    label={t("library.mobile.groupNone")}
                    selected={query.group == null}
                    onSelect={() => selectGroup(undefined)}
                  />
                  {LIBRARY_GROUP_OPTIONS.map((option) => (
                    <GroupOptionRow
                      key={option.value}
                      label={t(option.labelKey as never)}
                      selected={query.group === option.value}
                      onSelect={() => selectGroup(option.value)}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            <label className="flex w-full items-center gap-3">
              <span className="min-w-0 flex-1 text-sm text-nav-text">
                {t("library.mobile.showTitleAndPlatform")}
              </span>
              <Switch
                size="sm"
                color="brand"
                checked={showTitleAndPlatform}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  displayPrefs.patchGridPrefs({
                    cover: {
                      title: checked,
                      platformAndPlaytime: checked,
                    },
                  });
                }}
                aria-label={t("library.mobile.showTitleAndPlatform")}
              />
            </label>

            <label className="flex w-full items-center gap-3">
              <span className="min-w-0 flex-1 text-sm text-nav-text">
                {t("library.mobile.showRating")}
              </span>
              <Switch
                size="sm"
                color="brand"
                checked={displayPrefs.grid.cover.rating}
                onChange={(event) =>
                  displayPrefs.patchGridPrefs({
                    cover: { rating: event.currentTarget.checked },
                  })
                }
                aria-label={t("library.mobile.showRating")}
              />
            </label>
          </section>
        </div>
      </div>
    </Modal>
  );
}

function GroupOptionRow({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-2.5 border-b border-nav-border px-3.5 py-2.5 text-left text-sm transition-colors last:border-b-0 hover:bg-nav-raised/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
        selected ? "font-medium text-brand" : "text-nav-text",
      )}
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {selected ? <IconCheck size={16} aria-hidden /> : null}
    </button>
  );
}
