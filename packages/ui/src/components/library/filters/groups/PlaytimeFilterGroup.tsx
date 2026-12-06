import { RangeSlider } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  getLibraryPlaytimePreset,
  LIBRARY_PLAYTIME_PRESETS,
} from "#@/components/library/state/presets";
import {
  hoursToSeconds,
  parseHoursInput,
  secondsToHoursInput,
  setPlaytimeBounds,
  togglePlaytimePreset,
} from "../filterDraft";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

const RANGE_INPUT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-nav-border bg-nav-surface px-2.5 text-xs text-nav-text placeholder:text-dimmed-1 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";

/** Free-range bounds of the W3 slider; presets cover everything above it. */
const PLAYTIME_MAX_HOURS = 200;
const PLAYTIME_MAX_SECONDS = PLAYTIME_MAX_HOURS * 3600;
const PLAYTIME_STEP_HOURS = 0.5;

/** Seconds to the slider's hour scale, clamped to the slider domain. */
function toSliderHours(seconds: number | undefined, fallback: number): number {
  if (seconds == null) return fallback;
  const hours = Math.round((seconds / 3600) * 10) / 10;
  return Math.min(PLAYTIME_MAX_HOURS, Math.max(0, hours));
}

export function PlaytimeFilterGroup({
  value,
  onPatch,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();
  const activePreset = getLibraryPlaytimePreset(
    value.playtimeMinSeconds,
    value.playtimeMaxSeconds,
  );
  const hasBounds =
    value.playtimeMinSeconds != null || value.playtimeMaxSeconds != null;

  const minHours = toSliderHours(value.playtimeMinSeconds, 0);
  const maxHours = toSliderHours(value.playtimeMaxSeconds, PLAYTIME_MAX_HOURS);
  const sliderValue: [number, number] =
    minHours <= maxHours ? [minHours, maxHours] : [maxHours, minHours];

  /** The slider's domain edges mean "no bound" (0 h / no limit). */
  const handleRangeChange = ([nextMin, nextMax]: [number, number]) => {
    onPatch(
      setPlaytimeBounds(
        nextMin <= 0 ? undefined : hoursToSeconds(nextMin),
        nextMax >= PLAYTIME_MAX_HOURS ? undefined : hoursToSeconds(nextMax),
      ),
    );
  };

  const handleMinChange = (raw: string) => {
    const next = parseHoursInput(raw);
    if (next == null && raw.trim().length > 0) return;
    onPatch(
      setPlaytimeBounds(
        next == null ? undefined : Math.min(next, PLAYTIME_MAX_SECONDS),
        value.playtimeMaxSeconds,
      ),
    );
  };

  const handleMaxChange = (raw: string) => {
    const next = parseHoursInput(raw);
    if (next == null && raw.trim().length > 0) return;
    onPatch(
      setPlaytimeBounds(
        value.playtimeMinSeconds,
        next == null ? undefined : Math.min(next, PLAYTIME_MAX_SECONDS),
      ),
    );
  };

  return (
    <FilterGroup
      groupKey="playtime"
      label={t("library.filters.groups.playtime")}
      activeCount={hasBounds ? 1 : undefined}
      showHeader={showHeader}
    >
      <div className="flex flex-wrap gap-1.5">
        {LIBRARY_PLAYTIME_PRESETS.map((preset) => (
          <FilterChipToggle
            key={preset.value}
            variant={mobile ? "mobile" : "chip"}
            selected={activePreset?.value === preset.value}
            onClick={() => onPatch(togglePlaytimePreset(value, preset))}
            label={t(preset.labelKey as never)}
            optionKey={`playtime:${preset.value}`}
          />
        ))}
      </div>
      <RangeSlider
        value={sliderValue}
        onChange={handleRangeChange}
        min={0}
        max={PLAYTIME_MAX_HOURS}
        step={PLAYTIME_STEP_HOURS}
        precision={1}
        minRange={0}
        color="brand"
        size="sm"
        thumbFromLabel={`${t("library.filters.groups.playtime")} · ${t(
          "library.filters.playtime.minPlaceholder",
        )}`}
        thumbToLabel={`${t("library.filters.groups.playtime")} · ${t(
          "library.filters.playtime.maxPlaceholder",
        )}`}
        label={(hours) => t("library.filters.playtime.hours", { count: hours })}
        className="w-full"
        data-slot="library-filter-playtime-range"
      />
      <div className="flex w-full items-center gap-2">
        <input
          type="number"
          min={0}
          max={PLAYTIME_MAX_HOURS}
          step={PLAYTIME_STEP_HOURS}
          inputMode="decimal"
          aria-label={`${t("library.filters.groups.playtime")} · ${t(
            "library.filters.playtime.minPlaceholder",
          )}`}
          placeholder={t("library.filters.playtime.minPlaceholder")}
          value={secondsToHoursInput(value.playtimeMinSeconds)}
          onChange={(event) => handleMinChange(event.currentTarget.value)}
          className={RANGE_INPUT_CLASS}
          data-slot="library-filter-playtime-min"
        />
        <span className="shrink-0 text-xs text-dimmed-1">
          {t("library.filters.playtime.until")}
        </span>
        <input
          type="number"
          min={0}
          max={PLAYTIME_MAX_HOURS}
          step={PLAYTIME_STEP_HOURS}
          inputMode="decimal"
          aria-label={`${t("library.filters.groups.playtime")} · ${t(
            "library.filters.playtime.maxPlaceholder",
          )}`}
          placeholder={t("library.filters.playtime.maxPlaceholder")}
          value={secondsToHoursInput(value.playtimeMaxSeconds)}
          onChange={(event) => handleMaxChange(event.currentTarget.value)}
          className={RANGE_INPUT_CLASS}
          data-slot="library-filter-playtime-max"
        />
      </div>
      <p className="text-xs leading-snug text-dimmed-1">
        {t("library.filters.playtime.syncedNote")}
      </p>
    </FilterGroup>
  );
}
