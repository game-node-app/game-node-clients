import { useMemo, type ReactNode } from "react";
import { Menu } from "@mantine/core";
import {
  IconBooks,
  IconCategory,
  IconCheck,
  IconFilter,
  IconLayoutSidebar,
  IconStarFilled,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryViews } from "#@/components/library/hooks/useLibraryViews";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import { LibraryToolbarButton } from "#@/components/library/primitives/LibraryToolbarButton";
import { LibraryStatusDot } from "#@/components/library/primitives/LibraryStatusDot";
import { getLibraryStatusLabelKey } from "#@/components/library/primitives/types";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state/libraryQuery";
import { filterVisibleCollections } from "#@/components/library/util/filterVisibleCollections";
import { useLibraryNavigation } from "./navigation";
import {
  LIBRARY_MENU_DIVIDER_CLASS,
  LIBRARY_MENU_DROPDOWN_CLASS,
  LIBRARY_MENU_ITEM_ACTIVE_CLASS,
  LIBRARY_MENU_ITEM_CLASS,
  LIBRARY_MENU_LABEL_CLASS,
} from "./menuStyles";

export interface LibraryViewsSelectorProps {
  className?: string;
}

/**
 * 768–1023 px replacement for the rail: a "Saved views" menu with the same
 * built-in scopes, statuses, collections and saved views (design.md §4).
 */
export function LibraryViewsSelector({ className }: LibraryViewsSelectorProps) {
  const { t } = useTranslation();
  const { ownerId, isOwner, collectionId, query, librarySummary } =
    useLibrary();
  const navigation = useLibraryNavigation();
  const viewsQuery = useLibraryViews();
  const libraryQuery = useUserLibrary(ownerId);

  const views = useMemo(
    () => [...(viewsQuery.data ?? [])].sort((a, b) => a.position - b.position),
    [viewsQuery.data],
  );
  const collections = useMemo(
    () =>
      filterVisibleCollections(libraryQuery.data?.collections, isOwner) ?? [],
    [isOwner, libraryQuery.data?.collections],
  );

  const activeView = views.find((view) => view.id === query.view);
  const activeTitle =
    activeView?.name ??
    (query.scope === "favorites"
      ? t("library.rail.favorites")
      : query.status.length === 1
        ? t(getLibraryStatusLabelKey(query.status[0]))
        : collectionId
          ? (collections.find((collection) => collection.id === collectionId)
              ?.name ?? t("library.rail.collectionsGroup"))
          : t("library.rail.allGames"));

  const statusCount = (status: LibraryEntryStatus) =>
    librarySummary?.statuses?.find((facet) => facet.value === status)?.count;
  const collectionCount = (id: string) =>
    librarySummary?.collections?.find((facet) => facet.collectionId === id)
      ?.count;

  const item = (
    key: string,
    label: string,
    active: boolean,
    onClick: () => void,
    leftSection: ReactNode,
    count?: number,
  ) => (
    <Menu.Item
      key={key}
      onClick={onClick}
      leftSection={leftSection}
      rightSection={
        active ? (
          <IconCheck size={16} className="text-brand" aria-hidden />
        ) : count != undefined ? (
          <span className="text-xs text-dimmed-1 tabular-nums">{count}</span>
        ) : undefined
      }
      className={cn(
        LIBRARY_MENU_ITEM_CLASS,
        active && LIBRARY_MENU_ITEM_ACTIVE_CLASS,
      )}
      data-selected={active || undefined}
    >
      {label}
    </Menu.Item>
  );

  return (
    <div className={cn("flex w-full items-center", className)}>
      <Menu
        position="bottom-start"
        width={260}
        withinPortal
        shadow="xl"
        classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
      >
        <Menu.Target>
          <LibraryToolbarButton
            icon={IconLayoutSidebar}
            label={`${t("library.views.selectorLabel")}: ${activeTitle}`}
            chevron
          />
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label className={LIBRARY_MENU_LABEL_CLASS}>
            {t("library.views.selectorLabel")}
          </Menu.Label>
          {item(
            "all",
            t("library.rail.allGames"),
            query.view == null &&
              query.scope !== "favorites" &&
              query.status.length === 0 &&
              collectionId == null,
            navigation.goToAllGames,
            <IconBooks size={16} aria-hidden />,
            librarySummary?.total,
          )}
          {item(
            "favorites",
            t("library.rail.favorites"),
            query.view == null && query.scope === "favorites",
            navigation.goToFavorites,
            <IconStarFilled size={16} aria-hidden />,
            librarySummary?.favorites,
          )}

          <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
          <Menu.Label className={LIBRARY_MENU_LABEL_CLASS}>
            {t("library.rail.statusGroup")}
          </Menu.Label>
          {LIBRARY_ENTRY_STATUSES.map((status) =>
            item(
              status,
              t(getLibraryStatusLabelKey(status)),
              query.view == null &&
                query.scope !== "favorites" &&
                query.status.length === 1 &&
                query.status[0] === status,
              () => navigation.goToStatus(status),
              <LibraryStatusDot status={status} size={8} />,
              statusCount(status),
            ),
          )}

          {collections.length > 0 ? (
            <>
              <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
              <Menu.Label className={LIBRARY_MENU_LABEL_CLASS}>
                {t("library.rail.collectionsGroup")}
              </Menu.Label>
              {collections.map((collection) =>
                item(
                  collection.id,
                  collection.name,
                  collectionId === collection.id,
                  () => navigation.goToCollection(collection.id),
                  <IconCategory size={16} aria-hidden />,
                  collectionCount(collection.id),
                ),
              )}
            </>
          ) : null}

          {isOwner && views.length > 0 ? (
            <>
              <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
              <Menu.Label className={LIBRARY_MENU_LABEL_CLASS}>
                {t("library.rail.savedViewsGroup")}
              </Menu.Label>
              {views.map((view) =>
                item(
                  view.id,
                  view.name,
                  query.view === view.id,
                  () => navigation.goToView(view),
                  <IconFilter size={16} aria-hidden />,
                ),
              )}
            </>
          ) : null}
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}
