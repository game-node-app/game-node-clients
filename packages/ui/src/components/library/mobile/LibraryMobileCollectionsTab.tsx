import { useMemo } from "react";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import type { Game, LibrarySummaryCollectionDto } from "@repo/wrapper/server";
import { cn } from "#@/util";
import { useGames } from "#@/components/game/hooks/useGames";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryViews } from "#@/components/library/hooks/useLibraryViews";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import { filterVisibleCollections } from "#@/components/library/util/filterVisibleCollections";
import { LibraryMobileViewCard } from "./LibraryMobileViewCard";
import { LibraryMobileViewsManager } from "./LibraryMobileViewsManager";
import { LibraryMobileCollectionCard } from "./LibraryMobileCollectionCard";

/**
 * M7 "Coleções" segment: the owner's saved views as horizontal cards (tap to
 * apply, "Editar" opens the management sheet) and the visible collections with
 * their three-cover mosaics from the summary `gameIds`.
 */
export interface LibraryMobileCollectionsTabProps {
  className?: string;
}

export function LibraryMobileCollectionsTab({
  className,
}: LibraryMobileCollectionsTabProps) {
  const { t } = useTranslation();
  const { ownerId, isOwner, librarySummary, applyView } = useLibrary();
  const libraryQuery = useUserLibrary(ownerId);
  const viewsQuery = useLibraryViews();
  const [managerOpened, manager] = useDisclosure(false);

  const collections = useMemo(
    () =>
      filterVisibleCollections(libraryQuery.data?.collections, isOwner) ?? [],
    [isOwner, libraryQuery.data?.collections],
  );

  const facetByCollectionId = useMemo(() => {
    const map = new Map<string, LibrarySummaryCollectionDto>();
    for (const facet of librarySummary?.collections ?? []) {
      map.set(facet.collectionId, facet);
    }
    return map;
  }, [librarySummary?.collections]);

  const mosaicGameIds = useMemo(() => {
    const ids: number[] = [];
    const seen = new Set<number>();
    for (const collection of collections) {
      const facet = facetByCollectionId.get(collection.id);
      for (const gameId of facet?.gameIds.slice(0, 3) ?? []) {
        if (seen.has(gameId)) continue;
        seen.add(gameId);
        ids.push(gameId);
      }
    }
    return ids;
  }, [collections, facetByCollectionId]);

  const gamesQuery = useGames(
    {
      gameIds: mosaicGameIds.length > 0 ? mosaicGameIds : undefined,
      relations: { cover: true },
    },
    false,
    { ownerUserId: ownerId },
  );
  const gamesById = useMemo(() => {
    const map = new Map<number, Game>();
    for (const game of gamesQuery.data ?? []) map.set(game.id, game);
    return map;
  }, [gamesQuery.data]);

  const views = useMemo(
    () =>
      isOwner
        ? [...(viewsQuery.data ?? [])].sort(
            (left, right) => left.position - right.position,
          )
        : [],
    [isOwner, viewsQuery.data],
  );

  return (
    <div
      className={cn("flex w-full flex-col gap-3", className)}
      data-slot="library-mobile-collections-tab"
    >
      {views.length > 0 ? (
        <section className="flex w-full flex-col gap-3">
          <div className="flex w-full items-center gap-2">
            <h2 className="min-w-0 flex-1 text-sm font-semibold text-nav-text">
              {t("library.mobile.views")}
            </h2>
            <button
              type="button"
              onClick={manager.open}
              className="shrink-0 text-xs font-medium text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
              data-slot="library-mobile-edit-views"
            >
              {t("library.mobile.editViews")}
            </button>
          </div>

          <div className="flex w-full gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {views.map((view) => (
              <LibraryMobileViewCard
                key={view.id}
                view={view}
                onApply={() => applyView(view)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="flex w-full flex-col gap-2.5">
        <h2 className="text-sm font-semibold text-nav-text">
          {t("library.rail.collectionsGroup")}
          <span className="ml-1.5 text-xs font-normal text-dimmed-1">
            {collections.length}
          </span>
        </h2>

        <div className="flex flex-col gap-2.5">
          {collections.map((collection) => (
            <LibraryMobileCollectionCard
              key={collection.id}
              collection={collection}
              facet={facetByCollectionId.get(collection.id)}
              gamesById={gamesById}
            />
          ))}
        </div>
      </section>

      {isOwner ? (
        <LibraryMobileViewsManager
          opened={managerOpened}
          onClose={manager.close}
        />
      ) : null}
    </div>
  );
}
