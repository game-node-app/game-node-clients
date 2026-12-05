import { useMemo } from "react";
import { useTranslation } from "@repo/locales";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { getLibraryStatusLabelKey } from "#@/components/library/primitives/types";
import {
  getActiveLibraryFilterChips,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";
import {
  getLibraryPlaytimePreset,
  LIBRARY_ADDED_PRESETS,
} from "#@/components/library/state/presets";
import { LIBRARY_CONTENT_TYPE_GROUPS } from "#@/components/library/state/contentTypes";
import { useLibraryFilterSourceData } from "#@/components/library/filters/useLibraryFilterSourceData";

export interface LibraryFilterChipDescriptor {
  key: string;
  /** Translated group label, without the colon. */
  label: string;
  /** Translated selected values ("PC, PS5"). */
  value: string;
  /** Removes exactly this group; applied through `patchQuery`. */
  clear: Partial<LibraryQuery>;
}

const HOUR = 3600;

/**
 * Turns the URL-only filter chips of `library/state` into renderable text.
 * Platform, genre and collection names come from the same source data as the
 * filter panel (the resource lists and the collection list); an id that cannot
 * be resolved yet falls back to `#<id>` instead of hiding the chip.
 */
export function useActiveLibraryChips(): LibraryFilterChipDescriptor[] {
  const { t, i18n } = useTranslation();
  const { query } = useLibrary();
  const source = useLibraryFilterSourceData();
  const language = i18n.resolvedLanguage || i18n.language || "en";

  const platformNames = useMemo(
    () =>
      new Map(
        source.platforms.map((platform) => [platform.id, platform.shortName]),
      ),
    [source.platforms],
  );
  const genreNames = useMemo(
    () => new Map(source.genres.map((genre) => [genre.id, genre.name])),
    [source.genres],
  );
  const collectionNames = useMemo(
    () =>
      new Map(
        source.collections.map((collection) => [
          collection.id,
          collection.name,
        ]),
      ),
    [source.collections],
  );

  return useMemo(() => {
    const number = new Intl.NumberFormat(language, {
      maximumFractionDigits: 1,
    });
    // Chips always show the rating with one decimal ("4,0" / "4.0").
    const ratingNumber = new Intl.NumberFormat(language, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    const hours = (seconds: number) => number.format(seconds / HOUR);
    const years = (from?: number, to?: number) => {
      if (from != null && to != null) return `${from}–${to}`;
      if (from != null) return `${from}+`;
      if (to != null) return `–${to}`;
      return "";
    };

    const chips: LibraryFilterChipDescriptor[] = [];
    const search = query.search.trim();
    if (search.length > 0) {
      chips.push({
        key: "search",
        label: t("library.chips.labels.search"),
        value: search,
        clear: { search: "" },
      });
    }

    for (const chip of getActiveLibraryFilterChips(query)) {
      switch (chip.key) {
        case "status":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.status"),
            value: chip.values
              .map((status) => t(getLibraryStatusLabelKey(status)))
              .join(", "),
            clear: chip.clear,
          });
          break;
        case "platform":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.platform"),
            value: chip.values
              .map((id) => platformNames.get(id) ?? `#${id}`)
              .join(", "),
            clear: chip.clear,
          });
          break;
        case "genre":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.genre"),
            value: chip.values
              .map((id) => genreNames.get(id) ?? `#${id}`)
              .join(", "),
            clear: chip.clear,
          });
          break;
        case "collection":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.collection"),
            value: chip.values
              .map((id) => collectionNames.get(id) ?? t("library.views.title"))
              .join(", "),
            clear: chip.clear,
          });
          break;
        case "outsideCollections":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.outsideCollections"),
            value: t("library.chips.values.notInCollection"),
            clear: chip.clear,
          });
          break;
        case "favorite":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.favorite"),
            value: t("library.chips.values.favoritesOnly"),
            clear: chip.clear,
          });
          break;
        case "customCover":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.customCover"),
            value: t("library.chips.values.withCustomCover"),
            clear: chip.clear,
          });
          break;
        case "hasReview":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.hasReview"),
            value: t(
              chip.hasReview
                ? "library.chips.values.withReview"
                : "library.chips.values.withoutReview",
            ),
            clear: chip.clear,
          });
          break;
        case "rating": {
          const parts: string[] = [];
          if (chip.minRating != null) {
            parts.push(
              t("library.chips.values.ratingAtLeast", {
                rating: ratingNumber.format(chip.minRating),
              }),
            );
          }
          if (chip.includeUnrated) {
            parts.push(t("library.filters.rating.includeUnrated"));
          }
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.rating"),
            value:
              parts.length > 0
                ? parts.join(", ")
                : t("library.chips.values.withoutRating"),
            clear: chip.clear,
          });
          break;
        }
        case "playtime": {
          const preset = getLibraryPlaytimePreset(
            chip.minSeconds,
            chip.maxSeconds,
          );
          let value: string;
          if (preset) {
            value = t(preset.labelKey as never);
          } else if (chip.minSeconds != null && chip.maxSeconds != null) {
            value = t("library.chips.values.playtimeBetween", {
              min: hours(chip.minSeconds),
              max: hours(chip.maxSeconds),
            });
          } else if (chip.minSeconds != null) {
            value = t("library.chips.values.playtimeAtLeast", {
              hours: hours(chip.minSeconds),
            });
          } else {
            value = t("library.chips.values.playtimeAtMost", {
              hours: hours(chip.maxSeconds ?? 0),
            });
          }
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.playtime"),
            value,
            clear: chip.clear,
          });
          break;
        }
        case "releaseYear":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.releaseYear"),
            value: years(chip.from, chip.to),
            clear: chip.clear,
          });
          break;
        case "finishYear":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.finishYear"),
            value: years(chip.from, chip.to),
            clear: chip.clear,
          });
          break;
        case "added": {
          const option = LIBRARY_ADDED_PRESETS.find(
            (preset) => preset.value === chip.preset,
          );
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.added"),
            value:
              chip.preset === "custom"
                ? `${chip.from ?? "…"} – ${chip.to ?? "…"}`
                : option
                  ? t(option.labelKey as never)
                  : "",
            clear: chip.clear,
          });
          break;
        }
        case "visibility":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.visibility"),
            value: chip.values
              .map((level) => t(`library.filters.visibility.${level}` as never))
              .join(", "),
            clear: chip.clear,
          });
          break;
        case "type":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.type"),
            value: chip.values
              .map((value) => {
                const group = LIBRARY_CONTENT_TYPE_GROUPS.find(
                  (candidate) => candidate.value === value,
                );
                return group ? t(group.labelKey as never) : value;
              })
              .join(", "),
            clear: chip.clear,
          });
          break;
        case "common":
          chips.push({
            key: chip.key,
            label: t("library.chips.labels.common"),
            value: t("library.chips.values.common"),
            clear: chip.clear,
          });
          break;
      }
    }

    return chips;
  }, [collectionNames, genreNames, language, platformNames, query, t]);
}
