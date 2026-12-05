import { useMemo } from "react";
import type { Game } from "@repo/wrapper/server";
import { useGamesResource } from "#@/components/game/hooks/useGamesResource";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import {
  LIBRARY_ENTRY_STATUSES,
  LIBRARY_QUERY_VISIBILITY_VALUES,
  type LibraryEntryStatus,
  type LibraryVisibility,
} from "#@/components/library/state/libraryQuery";
import {
  LIBRARY_CONTENT_TYPE_GROUPS,
  type LibraryContentTypeGroup,
} from "#@/components/library/state/contentTypes";

export interface LibraryFilterPlatformOption {
  id: number;
  /** Full platform name ("PC (Microsoft Windows)"). */
  name: string;
  /** Short name used by the mobile chips ("PC"). */
  shortName: string;
  count: number;
}

export interface LibraryFilterGenreOption {
  id: number;
  name: string;
  count: number;
}

export interface LibraryFilterCollectionOption {
  id: string;
  name: string;
  count: number | undefined;
}

/**
 * Display data of the filter panel: option names (platforms, genres,
 * collections) resolved once and the summary facet counts. Everything the
 * panel renders as a count comes from `librarySummary`, never from a loaded
 * page.
 */
export interface LibraryFilterSourceData {
  total: number | undefined;
  statusCounts: Record<LibraryEntryStatus, number>;
  platforms: LibraryFilterPlatformOption[];
  genres: LibraryFilterGenreOption[];
  collections: LibraryFilterCollectionOption[];
  contentTypeCounts: Record<LibraryContentTypeGroup, number>;
  visibilityCounts: Record<LibraryVisibility, number>;
  favorites: number | undefined;
  outsideAnyCollection: number | undefined;
  customCovers: number | undefined;
  reviews: number | undefined;
  unrated: number | undefined;
  inCommon: number | undefined;
  totalPlaytimeSeconds: number | undefined;
  isOwner: boolean;
}

function emptyStatusCounts(): Record<LibraryEntryStatus, number> {
  return LIBRARY_ENTRY_STATUSES.reduce(
    (counts, status) => {
      counts[status] = 0;
      return counts;
    },
    {} as Record<LibraryEntryStatus, number>,
  );
}

function emptyVisibilityCounts(): Record<LibraryVisibility, number> {
  return LIBRARY_QUERY_VISIBILITY_VALUES.reduce(
    (counts, visibility) => {
      counts[visibility] = 0;
      return counts;
    },
    {} as Record<LibraryVisibility, number>,
  );
}

function emptyContentTypeCounts(): Record<LibraryContentTypeGroup, number> {
  return LIBRARY_CONTENT_TYPE_GROUPS.reduce(
    (counts, group) => {
      counts[group.value] = 0;
      return counts;
    },
    {} as Record<LibraryContentTypeGroup, number>,
  );
}

function getContentTypeOfCategory(
  category: number,
): LibraryContentTypeGroup | undefined {
  return LIBRARY_CONTENT_TYPE_GROUPS.find((group) =>
    group.categories.includes(category),
  )?.value;
}

export function useLibraryFilterSourceData(): LibraryFilterSourceData {
  const { ownerId, isOwner, librarySummary } = useLibrary();
  const platformsQuery = useGamesResource("platforms");
  const genresQuery = useGamesResource("genres");
  const libraryQuery = useUserLibrary(ownerId);

  const platformsData = platformsQuery.data as Game["platforms"] | undefined;
  const genresData = genresQuery.data as Game["genres"] | undefined;

  return useMemo(() => {
    const statusCounts = emptyStatusCounts();
    for (const facet of librarySummary?.statuses ?? []) {
      const status = String(facet.value) as LibraryEntryStatus;
      if (status in statusCounts) {
        statusCounts[status] = facet.count;
      }
    }

    const platformById = new Map(
      (platformsData ?? []).map((platform) => [platform.id, platform]),
    );
    const platforms = (librarySummary?.platforms ?? [])
      .map((facet) => {
        const id = Number(facet.value);
        const platform = platformById.get(id);
        return {
          id,
          name: platform?.name ?? `#${id}`,
          shortName: platform?.abbreviation || platform?.name || `#${id}`,
          count: facet.count,
        };
      })
      .sort((left, right) => right.count - left.count);

    const genreById = new Map(
      (genresData ?? []).map((genre) => [genre.id, genre]),
    );
    const genres = (librarySummary?.genres ?? [])
      .map((facet) => {
        const id = Number(facet.value);
        return {
          id,
          name: genreById.get(id)?.name ?? `#${id}`,
          count: facet.count,
        };
      })
      .sort(
        (left, right) =>
          right.count - left.count || left.name.localeCompare(right.name),
      );

    const collectionCounts = new Map(
      (librarySummary?.collections ?? []).map((facet) => [
        facet.collectionId,
        facet.count,
      ]),
    );
    const collections = [...(libraryQuery.data?.collections ?? [])]
      .map((collection) => ({
        id: collection.id,
        name: collection.name,
        count: collectionCounts.get(collection.id),
      }))
      .sort(
        (left, right) =>
          (right.count ?? 0) - (left.count ?? 0) ||
          left.name.localeCompare(right.name),
      );

    const contentTypeCounts = emptyContentTypeCounts();
    for (const facet of librarySummary?.categories ?? []) {
      const group = getContentTypeOfCategory(Number(facet.value));
      if (group) contentTypeCounts[group] += facet.count;
    }

    const visibilityCounts = emptyVisibilityCounts();
    for (const facet of librarySummary?.visibility ?? []) {
      const visibility = String(facet.value) as LibraryVisibility;
      if (visibility in visibilityCounts) {
        visibilityCounts[visibility] = facet.count;
      }
    }

    return {
      total: librarySummary?.total,
      statusCounts,
      platforms,
      genres,
      collections,
      contentTypeCounts,
      visibilityCounts,
      favorites: librarySummary?.favorites,
      outsideAnyCollection: librarySummary?.outsideAnyCollection,
      customCovers: librarySummary?.hasCustomCover,
      reviews: librarySummary?.hasReview,
      unrated: librarySummary?.unrated,
      inCommon: librarySummary?.inCommon,
      totalPlaytimeSeconds: librarySummary?.totalPlaytime,
      isOwner,
    };
  }, [
    librarySummary,
    platformsData,
    genresData,
    libraryQuery.data?.collections,
    isOwner,
  ]);
}
