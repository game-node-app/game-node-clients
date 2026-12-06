import { IconCalendar } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { LIBRARY_ADDED_PRESETS } from "#@/components/library/state/presets";
import { setAddedCustomDates, toggleAddedPreset } from "../filterDraft";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

const DATE_INPUT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-nav-border bg-nav-surface px-2.5 text-xs text-nav-text focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";

export function AddedFilterGroup({
  value,
  onPatch,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();

  return (
    <FilterGroup
      groupKey="added"
      label={t("library.filters.groups.added")}
      activeCount={value.added != null ? 1 : undefined}
      showHeader={showHeader}
    >
      <div className="flex flex-wrap gap-1.5">
        {LIBRARY_ADDED_PRESETS.map((preset) => (
          <FilterChipToggle
            key={preset.value}
            variant={mobile ? "mobile" : "chip"}
            selected={value.added === preset.value}
            onClick={() => onPatch(toggleAddedPreset(value, preset.value))}
            label={t(preset.labelKey as never)}
            leading={
              preset.value === "custom" ? (
                <IconCalendar size={12} aria-hidden />
              ) : null
            }
            optionKey={`added:${preset.value}`}
          />
        ))}
      </div>
      {value.added === "custom" ? (
        <div className="flex w-full items-center gap-2">
          <input
            type="date"
            aria-label={`${t("library.filters.added.custom")} · ${t(
              "library.filters.releaseYear.from",
            )}`}
            value={value.addedFrom ?? ""}
            onChange={(event) =>
              onPatch(
                setAddedCustomDates(
                  event.currentTarget.value || undefined,
                  value.addedTo,
                ),
              )
            }
            className={DATE_INPUT_CLASS}
            data-slot="library-filter-added-from"
          />
          <span className="shrink-0 text-xs text-dimmed-1">
            {t("library.filters.playtime.until")}
          </span>
          <input
            type="date"
            aria-label={`${t("library.filters.added.custom")} · ${t(
              "library.filters.releaseYear.to",
            )}`}
            value={value.addedTo ?? ""}
            onChange={(event) =>
              onPatch(
                setAddedCustomDates(
                  value.addedFrom,
                  event.currentTarget.value || undefined,
                ),
              )
            }
            className={DATE_INPUT_CLASS}
            data-slot="library-filter-added-to"
          />
        </div>
      ) : null}
    </FilterGroup>
  );
}
