import type { ComponentType, ReactNode } from "react";
import { Checkbox, Popover, Switch } from "@mantine/core";
import type { IconProps } from "@tabler/icons-react";
import {
  IconCalendar,
  IconChevronDown,
  IconChevronUp,
  IconCircleCheck,
  IconClock,
  IconDeviceGamepad2,
  IconEye,
  IconFolder,
  IconLayoutGrid,
  IconLock,
  IconStarFilled,
  IconTable,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import type { LibraryCoverDisplayPrefs } from "#@/components/library/state/displayPrefs";
import {
  LIBRARY_COVER_SIZES,
  LIBRARY_TABLE_COLUMNS,
  type LibraryCoverSize,
  type LibraryDensity,
  type LibraryLayout,
  type LibraryTableColumn,
} from "#@/components/library/state/presets";

const SECTION_LABEL_CLASS =
  "text-[10px] font-semibold uppercase tracking-wide text-dimmed-1";

const COLUMN_ICONS: Record<LibraryTableColumn, ComponentType<IconProps>> = {
  status: IconCircleCheck,
  platforms: IconDeviceGamepad2,
  rating: IconStarFilled,
  playtime: IconClock,
  addedAt: IconCalendar,
  finishedAt: IconCalendar,
  releaseDate: IconCalendar,
  collections: IconFolder,
  visibility: IconEye,
};

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex w-full gap-0.5 rounded-md border border-nav-border bg-nav-surface p-0.5"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex-1 rounded-sm px-1 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
              selected
                ? "bg-nav-raised text-nav-text"
                : "text-dimmed-1 hover:text-nav-text",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function CoverSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Switch
      label={label}
      labelPosition="left"
      size="sm"
      color="brand"
      checked={checked}
      onChange={(event) => onChange(event.currentTarget.checked)}
      className="w-full"
      classNames={{
        body: "w-full items-center justify-between gap-2",
        label: "text-sm text-nav-text",
      }}
    />
  );
}

export interface LibraryDisplayPopoverProps {
  opened: boolean;
  onClose: () => void;
  /** Trigger button; the popover owns the panel. */
  children: ReactNode;
}

/**
 * W7 "Exibição" popover: layout, cover size, what appears on the cover,
 * density, the table column list with reordering and restoring the defaults.
 * Preferences are stored per device (one entry per layout).
 */
export function LibraryDisplayPopover({
  opened,
  onClose,
  children,
}: LibraryDisplayPopoverProps) {
  const { t } = useTranslation();
  const { query, patchQuery, displayPrefs } = useLibrary();
  const isTable = query.layout === "table";
  const gridPrefs = displayPrefs.grid;
  const tablePrefs = displayPrefs.table;

  const setCover = (patch: Partial<LibraryCoverDisplayPrefs>) =>
    displayPrefs.patchGridPrefs({ cover: patch });

  const toggleColumn = (column: LibraryTableColumn, visible: boolean) => {
    const hidden = new Set(tablePrefs.hiddenColumns);
    if (visible) hidden.delete(column);
    else hidden.add(column);
    displayPrefs.patchTablePrefs({
      hiddenColumns: LIBRARY_TABLE_COLUMNS.filter((value) => hidden.has(value)),
    });
  };

  const moveColumn = (column: LibraryTableColumn, delta: -1 | 1) => {
    const columns = [...tablePrefs.columns];
    const index = columns.indexOf(column);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= columns.length) return;
    columns[index] = columns[target];
    columns[target] = column;
    displayPrefs.patchTablePrefs({ columns });
  };

  return (
    <Popover
      opened={opened}
      onChange={(next) => {
        if (!next) onClose();
      }}
      position="bottom-end"
      width={300}
      withinPortal
      shadow="xl"
    >
      <Popover.Target>{children}</Popover.Target>
      <Popover.Dropdown className="rounded-xl border border-line-strong bg-nav-raised p-4">
        <div className="flex w-full flex-col gap-4">
          <section className="flex flex-col gap-2">
            <p className={SECTION_LABEL_CLASS}>{t("library.display.layout")}</p>
            <div className="flex w-full gap-1.5">
              {(
                [
                  {
                    value: "grid" as LibraryLayout,
                    labelKey: "library.display.grid",
                    icon: IconLayoutGrid,
                  },
                  {
                    value: "table" as LibraryLayout,
                    labelKey: "library.display.table",
                    icon: IconTable,
                  },
                ] satisfies {
                  value: LibraryLayout;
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
                      "flex flex-1 flex-col items-center gap-1.5 rounded-md border px-2 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                      selected
                        ? "border-brand bg-brand/[0.12] text-brand"
                        : "border-nav-border bg-nav-surface text-nav-muted hover:text-nav-text",
                    )}
                  >
                    <Icon size={18} aria-hidden />
                    {t(option.labelKey as never)}
                  </button>
                );
              })}
            </div>
          </section>

          {isTable ? (
            <section className="flex flex-col gap-2">
              <p className={SECTION_LABEL_CLASS}>
                {t("library.display.tableColumns")}
              </p>
              <p className="text-xs text-dimmed-1">
                {t("library.display.columnsHint")}
              </p>
              <div className="flex items-center gap-2 rounded-md px-1 py-1 opacity-70">
                <IconLock
                  size={14}
                  className="shrink-0 text-nav-muted"
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate text-sm text-nav-text">
                  {t("library.columns.game")}
                </span>
                <Checkbox
                  checked
                  disabled
                  size="xs"
                  radius={4}
                  color="brand"
                  aria-label={t("library.columns.game")}
                />
              </div>
              {tablePrefs.columns.map((column, index) => {
                const Icon = COLUMN_ICONS[column];
                const visible = !tablePrefs.hiddenColumns.includes(column);
                const label = t(`library.columns.${column}` as never);
                return (
                  <div
                    key={column}
                    className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-nav-surface"
                    data-slot="library-display-column"
                  >
                    <Icon
                      size={14}
                      className="shrink-0 text-nav-muted"
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate text-sm text-nav-text">
                      {label}
                    </span>
                    <span className="flex shrink-0 items-center">
                      <button
                        type="button"
                        aria-label={`${label}: ${t("library.views.moveUp")}`}
                        disabled={index === 0}
                        onClick={() => moveColumn(column, -1)}
                        className="inline-flex size-5 items-center justify-center rounded text-dimmed-1 hover:text-nav-text disabled:opacity-30"
                      >
                        <IconChevronUp size={12} aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-label={`${label}: ${t("library.views.moveDown")}`}
                        disabled={index === tablePrefs.columns.length - 1}
                        onClick={() => moveColumn(column, 1)}
                        className="inline-flex size-5 items-center justify-center rounded text-dimmed-1 hover:text-nav-text disabled:opacity-30"
                      >
                        <IconChevronDown size={12} aria-hidden />
                      </button>
                    </span>
                    <Checkbox
                      checked={visible}
                      onChange={(event) =>
                        toggleColumn(column, event.currentTarget.checked)
                      }
                      size="xs"
                      radius={4}
                      color="brand"
                      aria-label={label}
                    />
                  </div>
                );
              })}
            </section>
          ) : (
            <>
              <section className="flex flex-col gap-2">
                <p className={SECTION_LABEL_CLASS}>
                  {t("library.display.coverSize")}
                </p>
                <Segmented<LibraryCoverSize>
                  value={gridPrefs.coverSize}
                  ariaLabel={t("library.display.coverSize")}
                  options={LIBRARY_COVER_SIZES.map((size) => ({
                    value: size,
                    label: t(`library.display.coverSizeShort.${size}` as never),
                  }))}
                  onChange={(coverSize) =>
                    displayPrefs.patchGridPrefs({ coverSize })
                  }
                />
              </section>

              <section className="flex flex-col gap-2">
                <p className={SECTION_LABEL_CLASS}>
                  {t("library.display.showOnCover")}
                </p>
                <CoverSwitch
                  label={t("library.display.titleAndYear")}
                  checked={gridPrefs.cover.title}
                  onChange={(title) => setCover({ title })}
                />
                <CoverSwitch
                  label={t("library.display.status")}
                  checked={gridPrefs.cover.status}
                  onChange={(status) => setCover({ status })}
                />
                <CoverSwitch
                  label={t("library.display.platformAndPlaytime")}
                  checked={gridPrefs.cover.platformAndPlaytime}
                  onChange={(platformAndPlaytime) =>
                    setCover({ platformAndPlaytime })
                  }
                />
                <CoverSwitch
                  label={t("library.display.rating")}
                  checked={gridPrefs.cover.rating}
                  onChange={(rating) => setCover({ rating })}
                />
                <CoverSwitch
                  label={t("library.display.favorite")}
                  checked={gridPrefs.cover.favorite}
                  onChange={(favorite) => setCover({ favorite })}
                />
                <CoverSwitch
                  label={t("library.display.quickActions")}
                  checked={gridPrefs.cover.quickActions}
                  onChange={(quickActions) => setCover({ quickActions })}
                />
              </section>

              <section className="flex flex-col gap-2">
                <p className={SECTION_LABEL_CLASS}>
                  {t("library.display.density")}
                </p>
                <Segmented<LibraryDensity>
                  value={gridPrefs.density}
                  ariaLabel={t("library.display.density")}
                  options={[
                    {
                      value: "comfortable",
                      label: t("library.display.densityComfortable"),
                    },
                    {
                      value: "compact",
                      label: t("library.display.densityCompact"),
                    },
                  ]}
                  onChange={(density) =>
                    displayPrefs.patchGridPrefs({ density })
                  }
                />
              </section>
            </>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => displayPrefs.reset(query.layout)}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
            >
              {t("library.display.restoreDefaults")}
            </button>
            <span className="flex-1" />
            <span className="text-xs text-dimmed-1">
              {t("library.display.savedOnDevice")}
            </span>
          </div>
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}
