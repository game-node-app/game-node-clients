import { useMemo } from "react";
import { useTranslation } from "@repo/locales";
import { LIBRARY_CONTENT_TYPE_GROUPS } from "#@/components/library/state/contentTypes";
import {
  LIBRARY_ADDED_PRESETS,
  LIBRARY_PLAYTIME_PRESETS,
  LIBRARY_RATING_PRESETS,
} from "#@/components/library/state/presets";
import { LIBRARY_ENTRY_STATUSES } from "#@/components/library/state/libraryQuery";
import type { LibraryFilterSourceData } from "./useLibraryFilterSourceData";

export type LibraryFilterGroupKey =
  | "status"
  | "platforms"
  | "library"
  | "rating"
  | "playtime"
  | "releaseYear"
  | "added"
  | "genre"
  | "contentType"
  | "collections"
  | "visibility";

/**
 * "Buscar filtro" matching: a group stays visible when the typed text appears
 * in its title, its options or its known synonyms. It only filters the panel;
 * it never edits the draft.
 */
export function useFilterGroupSearch(source: LibraryFilterSourceData) {
  const { t } = useTranslation();

  const groupText = useMemo<Record<LibraryFilterGroupKey, string>>(
    () => ({
      status: [
        t("library.filters.groups.status"),
        ...LIBRARY_ENTRY_STATUSES.map((status) =>
          t(`library.status.${status}`),
        ),
        t("library.filters.status.multiple"),
      ].join(" "),
      platforms: [
        t("library.filters.groups.platforms"),
        ...source.platforms.flatMap((platform) => [
          platform.name,
          platform.shortName,
        ]),
      ].join(" "),
      library: [
        t("library.filters.groups.library"),
        t("library.filters.toggles.favorites"),
        t("library.filters.toggles.customCover"),
        t("library.filters.toggles.hasReview"),
      ].join(" "),
      rating: [
        t("library.filters.groups.rating"),
        t("library.filters.rating.any"),
        ...LIBRARY_RATING_PRESETS.map((preset) =>
          t("library.filters.rating.atLeast", { rating: preset.value }),
        ),
        t("library.filters.rating.includeUnrated"),
      ].join(" "),
      playtime: [
        t("library.filters.groups.playtime"),
        ...LIBRARY_PLAYTIME_PRESETS.map((preset) =>
          t(preset.labelKey as never),
        ),
        t("library.filters.playtime.minPlaceholder"),
        t("library.filters.playtime.maxPlaceholder"),
        t("library.filters.playtime.syncedNote"),
      ].join(" "),
      releaseYear: [
        t("library.filters.groups.releaseYear"),
        t("library.filters.releaseYear.from"),
        t("library.filters.releaseYear.to"),
      ].join(" "),
      added: [
        t("library.filters.groups.added"),
        ...LIBRARY_ADDED_PRESETS.map((preset) => t(preset.labelKey as never)),
      ].join(" "),
      genre: [
        t("library.filters.groups.genre"),
        ...source.genres.map((genre) => genre.name),
      ].join(" "),
      contentType: [
        t("library.filters.groups.contentType"),
        ...LIBRARY_CONTENT_TYPE_GROUPS.map((group) =>
          t(group.labelKey as never),
        ),
      ].join(" "),
      collections: [
        t("library.filters.groups.collections"),
        t("library.filters.collections.searchPlaceholder"),
        t("library.filters.collections.notInCollection"),
        ...source.collections.map((collection) => collection.name),
      ].join(" "),
      visibility: [
        t("library.filters.groups.visibility"),
        t("library.filters.visibility.public"),
        t("library.filters.visibility.followers"),
        t("library.filters.visibility.private"),
        t("library.filters.visibility.all"),
      ].join(" "),
    }),
    [t, source.platforms, source.genres, source.collections],
  );

  return useMemo(() => {
    const normalized = Object.fromEntries(
      Object.entries(groupText).map(([key, text]) => [
        key,
        text.toLocaleLowerCase(),
      ]),
    ) as Record<LibraryFilterGroupKey, string>;

    return (key: LibraryFilterGroupKey, search: string): boolean => {
      const needle = search.trim().toLocaleLowerCase();
      if (needle.length === 0) return true;
      return normalized[key].includes(needle);
    };
  }, [groupText]);
}
