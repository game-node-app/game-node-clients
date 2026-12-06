import { RangeSlider } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { parseYearInput, setReleaseYearBounds } from "../filterDraft";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

const RANGE_INPUT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-nav-border bg-nav-surface px-2.5 text-xs text-nav-text placeholder:text-dimmed-1 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";

/** Oldest release year offered by the W3 slider. */
const RELEASE_YEAR_MIN = 1950;
const CURRENT_YEAR = new Date().getFullYear();

export function YearRangeFilterGroup({
  value,
  onPatch,
  showHeader = true,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();
  // A saved view can carry years outside the default domain; keep them visible
  // instead of snapping the thumb away from its input.
  const domainMin = Math.min(
    RELEASE_YEAR_MIN,
    value.releaseYearFrom ?? RELEASE_YEAR_MIN,
    value.releaseYearTo ?? RELEASE_YEAR_MIN,
  );
  const domainMax = Math.max(
    CURRENT_YEAR,
    value.releaseYearFrom ?? CURRENT_YEAR,
    value.releaseYearTo ?? CURRENT_YEAR,
  );

  const fromValue = Math.min(
    domainMax,
    Math.max(domainMin, value.releaseYearFrom ?? domainMin),
  );
  const toValue = Math.min(
    domainMax,
    Math.max(domainMin, value.releaseYearTo ?? domainMax),
  );
  const sliderValue: [number, number] =
    fromValue <= toValue ? [fromValue, toValue] : [toValue, fromValue];

  const clampYear = (year: number) =>
    Math.min(domainMax, Math.max(domainMin, year));

  /** The slider's domain edges mean "no bound". */
  const handleRangeChange = ([nextFrom, nextTo]: [number, number]) => {
    onPatch(
      setReleaseYearBounds(
        nextFrom <= domainMin ? undefined : nextFrom,
        nextTo >= domainMax ? undefined : nextTo,
      ),
    );
  };

  const handleFromChange = (raw: string) => {
    const next = parseYearInput(raw);
    if (next == null && raw.trim().length > 0) return;
    onPatch(
      setReleaseYearBounds(
        next == null ? undefined : clampYear(next),
        value.releaseYearTo,
      ),
    );
  };

  const handleToChange = (raw: string) => {
    const next = parseYearInput(raw);
    if (next == null && raw.trim().length > 0) return;
    onPatch(
      setReleaseYearBounds(
        value.releaseYearFrom,
        next == null ? undefined : clampYear(next),
      ),
    );
  };

  return (
    <FilterGroup
      groupKey="releaseYear"
      label={t("library.filters.groups.releaseYear")}
      activeCount={
        value.releaseYearFrom != null || value.releaseYearTo != null
          ? 1
          : undefined
      }
      showHeader={showHeader}
    >
      <RangeSlider
        value={sliderValue}
        onChange={handleRangeChange}
        min={domainMin}
        max={domainMax}
        step={1}
        precision={0}
        minRange={0}
        color="brand"
        size="sm"
        thumbFromLabel={t("library.filters.releaseYear.from")}
        thumbToLabel={t("library.filters.releaseYear.to")}
        label={(year) => String(year)}
        className="w-full"
        data-slot="library-filter-release-year-range"
      />
      <div className="flex w-full items-center gap-2">
        <input
          type="number"
          min={domainMin}
          max={domainMax}
          step={1}
          inputMode="numeric"
          aria-label={t("library.filters.releaseYear.from")}
          placeholder={t("library.filters.releaseYear.from")}
          value={value.releaseYearFrom ?? ""}
          onChange={(event) => handleFromChange(event.currentTarget.value)}
          className={RANGE_INPUT_CLASS}
          data-slot="library-filter-release-year-from"
        />
        <span className="shrink-0 text-xs text-dimmed-1">
          {t("library.filters.playtime.until")}
        </span>
        <input
          type="number"
          min={domainMin}
          max={domainMax}
          step={1}
          inputMode="numeric"
          aria-label={t("library.filters.releaseYear.to")}
          placeholder={t("library.filters.releaseYear.to")}
          value={value.releaseYearTo ?? ""}
          onChange={(event) => handleToChange(event.currentTarget.value)}
          className={RANGE_INPUT_CLASS}
          data-slot="library-filter-release-year-to"
        />
      </div>
    </FilterGroup>
  );
}
