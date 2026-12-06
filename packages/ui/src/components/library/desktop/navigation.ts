import { useCallback } from "react";
import type { LibraryView } from "@repo/wrapper/server";
import { useRouter } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import {
  clearLibraryFilters,
  DEFAULT_LIBRARY_QUERY_DEFAULTS,
  parseLibraryQuery,
  serializeLibraryQuery,
  type LibraryEntryStatus,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";

/**
 * A collection page defaults to the custom order, which is not a valid sort
 * for the library listing. Callers leaving a collection reset it here so the
 * next URL never asks the server for `orderBy[userCustom]` outside a collection.
 */
export function toLibraryPageQuery(query: LibraryQuery): LibraryQuery {
  if (query.sort !== "userCustom") return query;

  return {
    ...query,
    sort: DEFAULT_LIBRARY_QUERY_DEFAULTS.sort,
    dir: DEFAULT_LIBRARY_QUERY_DEFAULTS.dir,
  };
}

export function buildLibraryHref(ownerId: string, query: LibraryQuery): string {
  const queryString = serializeLibraryQuery(toLibraryPageQuery(query));
  return queryString.length > 0
    ? `/library/${ownerId}?${queryString}`
    : `/library/${ownerId}`;
}

export function buildCollectionHref(
  ownerId: string,
  collectionId: string,
): string {
  return `/library/${ownerId}/collection/${collectionId}`;
}

/** Collection page of the active library, used by the "See all" link. */
export function buildCollectionsListHref(ownerId: string, isOwner: boolean) {
  return isOwner
    ? "/profile?tab=collections"
    : `/profile/${ownerId}?tab=collections`;
}

/**
 * URL-backed navigation shared by the sidebar, header and tablet view selector.
 * On a collection page every library-scope action leaves the collection route;
 * elsewhere the query is patched in place (same replace/shallow contract as
 * `useLibraryQueryState`).
 */
export function useLibraryNavigation() {
  const router = useRouter();
  const { ownerId, collectionId, query, patchQuery, onNavigate } = useLibrary();

  const navigate = useCallback(
    (next: LibraryQuery) => {
      // Surfaces outside the listing (the entry page rail) cannot patch the
      // current URL: they push the equivalent library href instead.
      if (onNavigate) {
        onNavigate(buildLibraryHref(ownerId, next));
        return;
      }
      if (!collectionId) {
        patchQuery(next);
        return;
      }

      void router.push(buildLibraryHref(ownerId, next), {
        replace: true,
        shallow: true,
        scroll: false,
      });
    },
    [collectionId, onNavigate, ownerId, patchQuery, router],
  );

  const goToAllGames = useCallback(() => {
    navigate({
      ...clearLibraryFilters(query),
      scope: undefined,
      view: undefined,
    });
  }, [navigate, query]);

  const goToFavorites = useCallback(() => {
    const base = query.view != null ? clearLibraryFilters(query) : query;
    navigate({
      ...base,
      status: [],
      scope: "favorites",
      view: undefined,
    });
  }, [navigate, query]);

  const goToStatus = useCallback(
    (status: LibraryEntryStatus) => {
      const base = query.view != null ? clearLibraryFilters(query) : query;
      navigate({
        ...base,
        status: [status],
        scope: undefined,
        view: undefined,
      });
    },
    [navigate, query],
  );

  const goToView = useCallback(
    (view: LibraryView) => {
      const parsed = parseLibraryQuery(new URLSearchParams(view.query));
      navigate({ ...parsed, view: view.id });
    },
    [navigate],
  );

  const goToCollection = useCallback(
    (targetCollectionId: string) => {
      const href = buildCollectionHref(ownerId, targetCollectionId);
      if (onNavigate) {
        onNavigate(href);
        return;
      }
      void router.push(href, {
        replace: true,
        shallow: true,
        scroll: false,
      });
    },
    [onNavigate, ownerId, router],
  );

  const goToCollectionsList = useCallback(
    (isOwner: boolean) => {
      const href = buildCollectionsListHref(ownerId, isOwner);
      if (onNavigate) {
        onNavigate(href);
        return;
      }
      void router.push(href, {
        shallow: true,
      });
    },
    [onNavigate, ownerId, router],
  );

  return {
    navigate,
    goToAllGames,
    goToFavorites,
    goToStatus,
    goToView,
    goToCollection,
    goToCollectionsList,
  };
}
