import { IconStarFilled } from "@tabler/icons-react";
import type { TFunction } from "i18next";
import { useTranslation } from "@repo/locales";
import { LIBRARY_RATING_PRESETS } from "#@/components/library/state/presets";
import { cn } from "#@/util";
import { setIncludeUnrated, toggleRatingFilter } from "../filterDraft";
import { FilterCheckboxRow } from "./FilterCheckboxRow";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

/** The last preset means "rated 5", without the plus sign of the others. */
function getRatingLabel(rating: number, t: TFunction) {
  return rating === 5
    ? t("library.chips.values.ratingExact", { rating })
    : t("library.filters.rating.atLeast", { rating });
}

export function RatingFilterGroup({
  value,
  onPatch,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();
  const activeLabel =
    value.minRating != null ? getRatingLabel(value.minRating, t) : undefined;
  // The mobile sheet shows the five segments of M2 (no 1+), one equal-width row.
  // A 1+ selection still gets its own selected segment so the state is visible.
  const presets = mobile
    ? LIBRARY_RATING_PRESETS.filter(
        (preset) => preset.value !== 1 || value.minRating === 1,
      )
    : LIBRARY_RATING_PRESETS;

  return (
    <FilterGroup
      groupKey="rating"
      label={t("library.filters.groups.rating")}
      activeLabel={activeLabel}
      activeCount={
        value.minRating == null && value.includeUnrated ? 1 : undefined
      }
      showHeader={showHeader}
    >
      <div
        className={cn(
          "gap-1.5",
          mobile
            ? cn(
                "grid w-full",
                presets.length > 4 ? "grid-cols-6" : "grid-cols-5",
              )
            : "flex flex-wrap gap-1",
        )}
      >
        <FilterChipToggle
          variant="segment"
          selected={value.minRating == null}
          onClick={() => onPatch({ minRating: undefined })}
          label={t("library.filters.rating.any")}
          optionKey="rating:any"
        />
        {presets.map((preset) => (
          <FilterChipToggle
            key={preset.value}
            variant="segment"
            selected={value.minRating === preset.value}
            onClick={() => onPatch(toggleRatingFilter(value, preset.value))}
            label={getRatingLabel(preset.value, t)}
            leading={<IconStarFilled size={12} aria-hidden />}
            optionKey={`rating:${preset.value}`}
          />
        ))}
      </div>
      <FilterCheckboxRow
        checked={value.includeUnrated}
        onChange={(checked) => onPatch(setIncludeUnrated(checked))}
        label={t("library.filters.rating.includeUnrated")}
        optionKey="rating:includeUnrated"
        className="mt-1"
      />
    </FilterGroup>
  );
}
