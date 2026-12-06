import dayjs from "dayjs";
import type { TFunction } from "i18next";
import {
  LIBRARY_CONTENT_TYPE_GROUPS,
  type LibraryContentTypeGroup,
} from "#@/components/library/state/contentTypes";
import type { LibraryActiveFilterChip } from "#@/components/library/state/libraryQuery";
import {
  LIBRARY_ADDED_PRESETS,
  LIBRARY_PLAYTIME_PRESETS,
} from "#@/components/library/state/presets";

export interface LibraryFilterChipText {
  key: string;
  /** Group label without the colon ("Platform"). */
  label: string;
  /** Human-readable selected values ("PC, PS5"). */
  value: string;
}

export interface LibraryFilterChipNames {
  platformNames: ReadonlyMap<number, string>;
  genreNames: ReadonlyMap<number, string>;
  collectionNames: ReadonlyMap<string, string>;
}

const EMPTY_NAMES: LibraryFilterChipNames = {
  platformNames: new Map(),
  genreNames: new Map(),
  collectionNames: new Map(),
};

function formatHours(seconds: number): string {
  const hours = Math.round((seconds / 3600) * 10) / 10;
  return String(hours);
}

function formatYearRange(
  from: number | undefined,
  to: number | undefined,
  t: TFunction,
): string {
  if (from != null && to != null) return `${from}–${to}`;
  if (from != null) {
    return `${t("library.filters.releaseYear.from")} ${from}`;
  }
  if (to != null) return `${t("library.filters.releaseYear.to")} ${to}`;
  return "";
}

function formatDate(value: string | undefined): string {
  return value ? dayjs(value).format("DD/MM/YYYY") : "…";
}

function formatAddedRange(
  from: string | undefined,
  to: string | undefined,
  t: TFunction,
): string {
  if (from != null && to != null) {
    return `${formatDate(from)} – ${formatDate(to)}`;
  }
  if (from != null) {
    return `${t("library.filters.releaseYear.from")} ${formatDate(from)}`;
  }
  if (to != null) {
    return `${t("library.filters.releaseYear.to")} ${formatDate(to)}`;
  }
  return "";
}

function formatContentTypes(
  values: LibraryContentTypeGroup[],
  t: TFunction,
): string {
  return LIBRARY_CONTENT_TYPE_GROUPS.filter((group) =>
    values.includes(group.value),
  )
    .map((group) => t(group.labelKey as never))
    .join(", ");
}

function formatChipValue(
  chip: LibraryActiveFilterChip,
  names: LibraryFilterChipNames,
  t: TFunction,
): string {
  switch (chip.key) {
    case "status":
      return chip.values
        .map((status) => t(`library.status.${status}`))
        .join(", ");
    case "platform":
      return chip.values
        .map((id) => names.platformNames.get(id) ?? `#${id}`)
        .join(", ");
    case "genre":
      return chip.values
        .map((id) => names.genreNames.get(id) ?? `#${id}`)
        .join(", ");
    case "collection":
      return chip.values
        .map((id) => names.collectionNames.get(id) ?? id)
        .join(", ");
    case "outsideCollections":
      return t("library.chips.values.notInCollection");
    case "favorite":
      return t("library.chips.values.favoritesOnly");
    case "customCover":
      return t("library.chips.values.withCustomCover");
    case "hasReview":
      return chip.hasReview
        ? t("library.chips.values.withReview")
        : t("library.chips.values.withoutReview");
    case "rating": {
      const values: string[] = [];
      if (chip.minRating != null) {
        values.push(
          t("library.chips.values.ratingAtLeast", {
            rating: chip.minRating,
          }),
        );
      }
      if (chip.includeUnrated) {
        values.push(t("library.chips.labels.noRating"));
      }
      return values.length > 0
        ? values.join(" · ")
        : t("library.chips.values.withoutRating");
    }
    case "playtime": {
      const preset = LIBRARY_PLAYTIME_PRESETS.find(
        (candidate) =>
          candidate.minSeconds === chip.minSeconds &&
          candidate.maxSeconds === chip.maxSeconds,
      );
      if (preset) return t(preset.labelKey as never);
      if (chip.minSeconds != null && chip.maxSeconds != null) {
        return t("library.chips.values.playtimeBetween", {
          min: formatHours(chip.minSeconds),
          max: formatHours(chip.maxSeconds),
        });
      }
      if (chip.minSeconds != null) {
        return t("library.chips.values.playtimeAtLeast", {
          hours: formatHours(chip.minSeconds),
        });
      }
      return t("library.chips.values.playtimeAtMost", {
        hours: formatHours(chip.maxSeconds ?? 0),
      });
    }
    case "releaseYear":
      return formatYearRange(chip.from, chip.to, t);
    case "finishYear":
      return formatYearRange(chip.from, chip.to, t);
    case "added": {
      if (chip.preset === "custom") {
        return (
          formatAddedRange(chip.from, chip.to, t) ||
          t("library.filters.added.custom")
        );
      }
      const preset = LIBRARY_ADDED_PRESETS.find(
        (candidate) => candidate.value === chip.preset,
      );
      return preset ? t(preset.labelKey as never) : chip.preset;
    }
    case "visibility":
      return chip.values
        .map((visibility) =>
          t(
            `library.chips.values.visibility${
              visibility.charAt(0).toUpperCase() + visibility.slice(1)
            }` as never,
          ),
        )
        .join(", ");
    case "type":
      return formatContentTypes(chip.values, t);
    case "common":
      return t("library.chips.values.common");
  }
}

/**
 * Turns the state module's unfiltered chip data into translated, readable
 * chips for "This view saves" and the active-filter row.
 */
export function formatLibraryFilterChips(
  chips: LibraryActiveFilterChip[],
  names: LibraryFilterChipNames,
  t: TFunction,
): LibraryFilterChipText[] {
  return chips.map((chip) => ({
    key: chip.key,
    label: t(`library.chips.labels.${chip.key}`),
    value: formatChipValue(chip, names ?? EMPTY_NAMES, t),
  }));
}
