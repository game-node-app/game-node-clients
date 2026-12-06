import { useMemo, useState, type ReactNode } from "react";
import { Menu } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconArchive,
  IconBookmark,
  IconBooks,
  IconCategory,
  IconChevronRight,
  IconCircleCheck,
  IconDeviceGamepad2,
  IconDots,
  IconEye,
  IconEyeOff,
  IconFilter,
  IconHistory,
  IconLayoutSidebar,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconStar,
  IconStarFilled,
  IconTrash,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { LibraryView } from "@repo/wrapper/server";
import { cn, Link, Modal } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import {
  useDeleteLibraryViewMutation,
  useLibraryViews,
  useSaveLibraryViewOrderMutation,
  useUpdateLibraryViewMutation,
} from "#@/components/library/hooks/useLibraryViews";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { LibraryCountBadge } from "#@/components/library/primitives/LibraryCountBadge";
import { LibraryRailItem } from "#@/components/library/primitives/LibraryRailItem";
import {
  getLibraryStatusLabelKey,
  LIBRARY_STATUS_TOKENS,
} from "#@/components/library/primitives/types";
import { CollectionCreateOrUpdateModal } from "#@/components/collection/form/modal/CollectionCreateOrUpdateModal";
import { LibrarySaveViewModal } from "#@/components/library/filters/LibrarySaveViewModal";
import {
  LIBRARY_ENTRY_STATUSES,
  parseLibraryQuery,
  toLibrarySummaryFilters,
  type LibraryEntryStatus,
} from "#@/components/library/state/libraryQuery";
import { filterVisibleCollections } from "#@/components/library/util/filterVisibleCollections";
import { buildCollectionsListHref, useLibraryNavigation } from "./navigation";
import {
  LIBRARY_MENU_DIVIDER_CLASS,
  LIBRARY_MENU_DROPDOWN_CLASS,
  LIBRARY_MENU_ITEM_CLASS,
} from "./menuStyles";

const MAX_RAIL_COLLECTIONS = 4;

const STATUS_ICONS = {
  playing: IconDeviceGamepad2,
  finished: IconCircleCheck,
  planned: IconBookmark,
  dropped: IconArchive,
  ongoing: IconHistory,
} as const;

function RailGroupLabel({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex w-full items-center gap-1.5 px-2 pb-1 pt-3">
      <p className="min-w-0 flex-1 text-xs text-nav-muted">{children}</p>
      {action}
    </div>
  );
}

interface SidebarViewItemProps {
  view: LibraryView;
  ownerId: string;
  active: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onApply: (view: LibraryView) => void;
  onRename: (view: LibraryView) => void;
  onUpdate: (view: LibraryView) => void;
  onToggleSidebar: (view: LibraryView) => void;
  onToggleDefault: (view: LibraryView) => void;
  onMove: (view: LibraryView, delta: -1 | 1) => void;
  onDelete: (view: LibraryView) => void;
}

function LibrarySidebarViewItem({
  view,
  ownerId,
  active,
  canMoveUp,
  canMoveDown,
  onApply,
  onRename,
  onUpdate,
  onToggleSidebar,
  onToggleDefault,
  onMove,
  onDelete,
}: SidebarViewItemProps) {
  const { t } = useTranslation();
  const parsed = useMemo(
    () => parseLibraryQuery(new URLSearchParams(view.query)),
    [view.query],
  );
  const summary = useLibrarySummary({
    ownerId,
    filters: toLibrarySummaryFilters(parsed),
    facets: [],
  });

  return (
    <div
      className={cn(
        "flex h-9 w-full items-center rounded-md pr-1 transition-colors",
        active ? "bg-nav-raised" : "hover:bg-nav-raised/60",
      )}
      data-slot="library-sidebar-view"
      data-active={active || undefined}
    >
      <button
        type="button"
        onClick={() => onApply(view)}
        aria-current={active ? "page" : undefined}
        className="flex h-full min-w-0 flex-1 items-center gap-3 rounded-md px-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/50"
      >
        <span
          className={cn(
            "flex size-4 shrink-0 items-center justify-center",
            active ? "text-brand" : "text-nav-muted",
          )}
        >
          <IconFilter size={16} aria-hidden />
        </span>
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-sm",
            active
              ? "font-semibold text-nav-text"
              : "font-normal text-nav-muted",
          )}
        >
          {view.name}
        </span>
      </button>
      {summary.data != undefined ? (
        <LibraryCountBadge
          count={summary.data.total}
          ariaLabel={t("library.views.count", { count: summary.data.total })}
          className={active ? "text-nav-muted" : undefined}
        />
      ) : null}
      <Menu
        position="bottom-end"
        width={230}
        withinPortal
        shadow="xl"
        classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
      >
        <Menu.Target>
          <button
            type="button"
            aria-label={`${view.name}: ${t("library.cover.more")}`}
            className="ml-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded text-dimmed-1 transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          >
            <IconDots size={14} aria-hidden />
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            className={LIBRARY_MENU_ITEM_CLASS}
            leftSection={<IconPencil size={16} aria-hidden />}
            onClick={() => onRename(view)}
          >
            {t("library.views.rename")}
          </Menu.Item>
          <Menu.Item
            className={LIBRARY_MENU_ITEM_CLASS}
            leftSection={<IconRefresh size={16} aria-hidden />}
            onClick={() => onUpdate(view)}
          >
            {t("library.views.update")}
          </Menu.Item>
          <Menu.Item
            className={LIBRARY_MENU_ITEM_CLASS}
            leftSection={
              view.showInSidebar ? (
                <IconEyeOff size={16} aria-hidden />
              ) : (
                <IconEye size={16} aria-hidden />
              )
            }
            onClick={() => onToggleSidebar(view)}
          >
            {view.showInSidebar
              ? t("library.views.hideFromSidebar")
              : t("library.views.showInSidebarAction")}
          </Menu.Item>
          <Menu.Item
            className={LIBRARY_MENU_ITEM_CLASS}
            leftSection={<IconStar size={16} aria-hidden />}
            onClick={() => onToggleDefault(view)}
          >
            {view.isDefault
              ? t("library.views.unsetDefault")
              : t("library.views.setDefault")}
          </Menu.Item>
          <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
          <Menu.Item
            className={LIBRARY_MENU_ITEM_CLASS}
            disabled={!canMoveUp}
            leftSection={<IconChevronUp size={16} aria-hidden />}
            onClick={() => onMove(view, -1)}
          >
            {t("library.views.moveUp")}
          </Menu.Item>
          <Menu.Item
            className={LIBRARY_MENU_ITEM_CLASS}
            disabled={!canMoveDown}
            leftSection={<IconChevronDown size={16} aria-hidden />}
            onClick={() => onMove(view, 1)}
          >
            {t("library.views.moveDown")}
          </Menu.Item>
          <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
          <Menu.Item
            className={cn(LIBRARY_MENU_ITEM_CLASS, "text-status-danger-text")}
            leftSection={<IconTrash size={16} aria-hidden />}
            onClick={() => onDelete(view)}
          >
            {t("library.views.delete")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}

export interface LibrarySidebarProps {
  className?: string;
  /** Controlled collapse state; when omitted the sidebar starts expanded. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * `inline` sits directly on the page canvas with a right hairline divider so
   * it reads as local library filters next to the elevated global Dock.
   * `overlay` uses a solid floating card when opened over the content.
   */
  variant?: "inline" | "overlay";
}

/**
 * W1 library rail: built-in scopes with summary counts, the five statuses, up
 * to four collections with a create action and "see all", and the owner's
 * saved views with their management menu.
 */
export function LibrarySidebar({
  className,
  collapsed = false,
  onCollapsedChange,
  variant = "inline",
}: LibrarySidebarProps) {
  const { t } = useTranslation();
  const { ownerId, isOwner, collectionId, query, patchQuery, librarySummary } =
    useLibrary();
  const navigation = useLibraryNavigation();
  const profileQuery = useUserProfile(ownerId);
  const username = profileQuery.data?.username;
  const libraryQuery = useUserLibrary(ownerId);
  const viewsQuery = useLibraryViews();
  const updateView = useUpdateLibraryViewMutation();
  const saveViewOrder = useSaveLibraryViewOrderMutation();
  const deleteView = useDeleteLibraryViewMutation();
  const [createOpened, create] = useDisclosure(false);
  const [editView, setEditView] = useState<LibraryView | null>(null);
  const [deleteState, setDeleteState] = useState<LibraryView | null>(null);

  const collections = useMemo(
    () =>
      filterVisibleCollections(libraryQuery.data?.collections, isOwner) ?? [],
    [isOwner, libraryQuery.data?.collections],
  );
  const orderedViews = useMemo(
    () => [...(viewsQuery.data ?? [])].sort((a, b) => a.position - b.position),
    [viewsQuery.data],
  );
  const sidebarViews = orderedViews.filter(
    (view) => view.showInSidebar || query.view === view.id,
  );

  if (collapsed) return null;

  const inLibraryScope = collectionId == null;
  const noActiveView = query.view == null;
  const allGamesActive =
    inLibraryScope &&
    noActiveView &&
    query.scope !== "favorites" &&
    query.status.length === 0;
  const favoritesActive = noActiveView && query.scope === "favorites";

  const statusCount = (status: LibraryEntryStatus) =>
    librarySummary?.statuses?.find((facet) => facet.value === status)?.count;

  const collectionCount = (id: string) =>
    librarySummary?.collections?.find((facet) => facet.collectionId === id)
      ?.count;

  const openRename = (view: LibraryView) => {
    setEditView(view);
  };
  const openUpdate = (view: LibraryView) => {
    setEditView(view);
  };
  const toggleSidebarVisibility = (view: LibraryView) => {
    updateView.mutate({
      id: view.id,
      dto: { showInSidebar: !view.showInSidebar },
    });
  };
  const toggleDefault = (view: LibraryView) => {
    updateView.mutate({ id: view.id, dto: { isDefault: !view.isDefault } });
  };
  const moveView = (view: LibraryView, delta: -1 | 1) => {
    const index = orderedViews.findIndex(
      (candidate) => candidate.id === view.id,
    );
    const target = index + delta;
    if (index < 0 || target < 0 || target >= orderedViews.length) return;
    const next = [...orderedViews];
    [next[index], next[target]] = [next[target], next[index]];
    saveViewOrder.mutate(next.map((candidate) => candidate.id));
  };
  const applyView = (view: LibraryView) => {
    navigation.goToView(view);
  };
  const confirmDelete = () => {
    if (!deleteState) return;
    const deletedId = deleteState.id;
    deleteView.mutate(deletedId, {
      onSuccess: () => {
        if (query.view === deletedId) {
          patchQuery({ view: undefined });
        }
        setDeleteState(null);
      },
    });
  };

  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col gap-1 self-start [scrollbar-width:thin]",
        variant === "overlay"
          ? "max-h-[calc(100dvh-6rem)] w-[232px] overflow-y-auto rounded-2xl border border-nav-border bg-nav-surface px-2 py-4 shadow-2xl"
          : "sticky top-[72px] max-h-[calc(100dvh-88px)] w-[224px] overflow-y-auto border-r border-line/70 bg-transparent pb-4 pr-3 pt-0.5",
        className,
      )}
      aria-label={
        isOwner
          ? t("library.rail.title")
          : t("library.rail.titleVisitor", { username: username ?? "…" })
      }
      data-slot="library-sidebar"
      data-variant={variant}
    >
      <div className="flex w-full items-center gap-2 px-2 pb-2">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-nav-text">
          {isOwner
            ? t("library.rail.title")
            : t("library.rail.titleVisitor", { username: username ?? "…" })}
        </p>
        {onCollapsedChange ? (
          <button
            type="button"
            onClick={() => onCollapsedChange(true)}
            aria-label={t("library.rail.collapse")}
            className="inline-flex size-6 shrink-0 items-center justify-center rounded text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          >
            <IconLayoutSidebar size={16} aria-hidden />
          </button>
        ) : null}
      </div>

      <LibraryRailItem
        icon={IconBooks}
        label={t("library.rail.allGames")}
        count={librarySummary?.total}
        active={allGamesActive}
        onClick={navigation.goToAllGames}
      />
      <LibraryRailItem
        icon={IconStarFilled}
        label={t("library.rail.favorites")}
        count={librarySummary?.favorites}
        active={favoritesActive}
        onClick={navigation.goToFavorites}
      />

      <RailGroupLabel>{t("library.rail.statusGroup")}</RailGroupLabel>
      {LIBRARY_ENTRY_STATUSES.map((status) => (
        <LibraryRailItem
          key={status}
          icon={STATUS_ICONS[status]}
          iconClassName={LIBRARY_STATUS_TOKENS[status].text}
          label={t(getLibraryStatusLabelKey(status))}
          count={statusCount(status)}
          active={
            noActiveView &&
            query.scope !== "favorites" &&
            query.status.length === 1 &&
            query.status[0] === status
          }
          onClick={() => navigation.goToStatus(status)}
        />
      ))}

      <RailGroupLabel
        action={
          isOwner ? (
            <button
              type="button"
              onClick={create.open}
              aria-label={t("library.rail.newCollection")}
              className="inline-flex size-5 shrink-0 items-center justify-center rounded text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
            >
              <IconPlus size={14} aria-hidden />
            </button>
          ) : undefined
        }
      >
        {t("library.rail.collectionsGroup")}
      </RailGroupLabel>
      {collections.slice(0, MAX_RAIL_COLLECTIONS).map((collection) => (
        <LibraryRailItem
          key={collection.id}
          icon={IconCategory}
          label={collection.name}
          count={collectionCount(collection.id)}
          active={collectionId === collection.id}
          onClick={() => navigation.goToCollection(collection.id)}
        />
      ))}
      {collections.length > MAX_RAIL_COLLECTIONS ? (
        <Link
          href={buildCollectionsListHref(ownerId, isOwner)}
          className="flex w-full items-center gap-1.5 px-3 py-1.5 text-xs text-nav-muted transition-colors hover:text-nav-text"
        >
          <span className="min-w-0 flex-1 truncate">
            {t("library.rail.seeAllCollections", {
              count: collections.length,
            })}
          </span>
          <IconChevronRight size={12} aria-hidden />
        </Link>
      ) : null}

      {isOwner && sidebarViews.length > 0 ? (
        <>
          <RailGroupLabel>{t("library.rail.savedViewsGroup")}</RailGroupLabel>
          {sidebarViews.map((view) => {
            const index = orderedViews.findIndex(
              (candidate) => candidate.id === view.id,
            );
            return (
              <LibrarySidebarViewItem
                key={view.id}
                view={view}
                ownerId={ownerId}
                active={query.view === view.id}
                canMoveUp={index > 0}
                canMoveDown={index >= 0 && index < orderedViews.length - 1}
                onApply={applyView}
                onRename={openRename}
                onUpdate={openUpdate}
                onToggleSidebar={toggleSidebarVisibility}
                onToggleDefault={toggleDefault}
                onMove={moveView}
                onDelete={setDeleteState}
              />
            );
          })}
        </>
      ) : null}

      {isOwner ? (
        <CollectionCreateOrUpdateModal
          opened={createOpened}
          onClose={create.close}
          collectionId={undefined}
        />
      ) : null}

      <LibrarySaveViewModal
        opened={editView != null}
        onClose={() => setEditView(null)}
        view={editView ?? undefined}
        onSaved={() => setEditView(null)}
      />

      <Modal
        opened={deleteState != null}
        onClose={() => setDeleteState(null)}
        title={t("library.views.delete")}
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-nav-text">
            {t("library.views.deleteConfirm", {
              name: deleteState?.name ?? "",
            })}
          </p>
          <p className="text-sm text-nav-muted">
            {t("library.views.deleteDescription")}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteState(null)}
              className="inline-flex h-9 items-center rounded-sm border border-nav-border bg-nav-surface px-4 text-sm font-medium text-nav-text transition-colors hover:bg-nav-raised"
            >
              {t("library.views.cancel")}
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleteView.isPending}
              className="inline-flex h-9 items-center rounded-sm bg-status-danger-text px-4 text-sm font-semibold text-on-danger transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {t("library.views.deleteConfirmAction")}
            </button>
          </div>
        </div>
      </Modal>
    </aside>
  );
}
