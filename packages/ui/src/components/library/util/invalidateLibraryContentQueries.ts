import type { QueryClient } from "@tanstack/react-query";

/**
 * Query key prefixes whose results change when games enter, leave or change
 * inside the signed-in user's library (manual add/edit/remove, importer).
 *
 * Prefixes are broad on purpose: hooks append owner/viewer ids and paging
 * after them. `invalidateQueries` only refetches the mounted ones right away;
 * the rest are flagged stale and refetch when their screen mounts again, so a
 * broad list costs no extra requests for screens the user never revisits.
 */
const LIBRARY_CONTENT_QUERY_PREFIXES: readonly (readonly unknown[])[] = [
  // Library grids, favorites, recent games and per-game library badges.
  ["collection-entries"],
  // Library sidebar: collections and their entry counts.
  ["library"],
  ["collection"],
  ["collections"],
  // Game lists that render library state.
  ["game", "all"],
  // Profile stats, journal and "added to library" activities.
  ["profile", "metrics"],
  ["journal"],
  ["activities"],
  // Library-size achievements.
  ["achievements", "progress"],
  // Review feeds render viewer shelf status and library context.
  ["reviews", "profile-feed"],
  ["reviews", "feed"],
  // Importer lists hide games already in the library (`excludeInLibrary`).
  ["importer", "entries"],
  // Picker counts and suggestions ("What to play?") come from library contents.
  ["recommendation", "picker"],
];

/**
 * Invalidates every cached read derived from the user's library contents.
 * Call it after any write that adds, removes or updates collection entries,
 * instead of listing keys at each call site.
 */
export function invalidateLibraryContentQueries(
  queryClient: QueryClient,
): Promise<void> {
  return Promise.all(
    LIBRARY_CONTENT_QUERY_PREFIXES.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey: [...queryKey] }),
    ),
  ).then(() => undefined);
}
