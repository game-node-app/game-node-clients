import { EGameCategory } from "#@/components/game/util/types";

/**
 * Content types the library filter groups together. The server filters by
 * `gameFilters.category` (`EGameCategory`), so each group is a fixed set of
 * numeric categories (design.md §2).
 */
export type LibraryContentTypeGroup = "main" | "dlc" | "remake" | "bundle";

export interface LibraryContentTypeGroupDefinition {
  value: LibraryContentTypeGroup;
  categories: number[];
  /** i18n key for the filter option and the active chip. */
  labelKey: string;
}

/**
 * Missing `types` on the URL means the server default: main, remaster, remake
 * and expanded games, which the screen presents as `main` + `remake`.
 */
export const DEFAULT_LIBRARY_CONTENT_TYPES: readonly LibraryContentTypeGroup[] =
  ["main", "remake"];

export const LIBRARY_CONTENT_TYPE_GROUPS: readonly LibraryContentTypeGroupDefinition[] =
  [
    {
      value: "main",
      categories: [
        EGameCategory.Main,
        EGameCategory.ExpandedGame,
        EGameCategory.Port,
      ],
      labelKey: "library.filters.contentTypes.main",
    },
    {
      value: "dlc",
      categories: [
        EGameCategory.DlcAddon,
        EGameCategory.Expansion,
        EGameCategory.StandaloneExpansion,
        EGameCategory.Episode,
        EGameCategory.Season,
      ],
      labelKey: "library.filters.contentTypes.dlc",
    },
    {
      value: "remake",
      categories: [EGameCategory.Remake, EGameCategory.Remaster],
      labelKey: "library.filters.contentTypes.remake",
    },
    {
      value: "bundle",
      categories: [EGameCategory.Bundle, EGameCategory.Pack],
      labelKey: "library.filters.contentTypes.bundle",
    },
  ];

export function isLibraryContentTypeGroup(
  value: string | null | undefined,
): value is LibraryContentTypeGroup {
  return (
    value === "main" ||
    value === "dlc" ||
    value === "remake" ||
    value === "bundle"
  );
}

/** Canonical order is the order of the filter panel: main, DLC, remake, bundle. */
export function sortLibraryContentTypes(
  types: LibraryContentTypeGroup[],
): LibraryContentTypeGroup[] {
  const seen = new Set(types);
  return LIBRARY_CONTENT_TYPE_GROUPS.map((group) => group.value).filter(
    (value) => seen.has(value),
  );
}

export function isDefaultLibraryContentTypes(
  types: LibraryContentTypeGroup[],
): boolean {
  const sorted = sortLibraryContentTypes(types);
  return (
    sorted.length === DEFAULT_LIBRARY_CONTENT_TYPES.length &&
    sorted.every(
      (value, index) => value === DEFAULT_LIBRARY_CONTENT_TYPES[index],
    )
  );
}

/**
 * Expands content-type groups into the numeric `EGameCategory` list sent in
 * `gameFilters.category`, deduplicated and sorted.
 */
export function getLibraryContentTypeCategories(
  types: LibraryContentTypeGroup[],
): number[] {
  const categories = new Set<number>();
  for (const group of LIBRARY_CONTENT_TYPE_GROUPS) {
    if (!types.includes(group.value)) continue;
    for (const category of group.categories) categories.add(category);
  }
  return [...categories].sort((a, b) => a - b);
}

/**
 * Reverse mapping used by the summary `categories` facet: numeric category
 * counts become one count per content-type group (a game may match one group
 * only, since the category sets are disjoint).
 */
export function getLibraryContentTypeGroupsFromCategories(
  categories: number[],
): LibraryContentTypeGroup[] {
  const groups = new Set<LibraryContentTypeGroup>();
  for (const group of LIBRARY_CONTENT_TYPE_GROUPS) {
    if (group.categories.some((category) => categories.includes(category))) {
      groups.add(group.value);
    }
  }
  return sortLibraryContentTypes([...groups]);
}
