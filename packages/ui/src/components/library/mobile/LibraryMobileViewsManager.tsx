import { useEffect, useMemo, useState, type ComponentType } from "react";
import {
  IconChevronDown,
  IconChevronUp,
  IconEye,
  IconEyeOff,
  IconFilter,
  IconPencil,
  IconStar,
  IconStarFilled,
  IconTrash,
  IconX,
  type IconProps,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { LibraryView } from "@repo/wrapper/server";
import { cn, Modal } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import {
  useDeleteLibraryViewMutation,
  useLibraryViews,
  useSaveLibraryViewOrderMutation,
  useUpdateLibraryViewMutation,
} from "#@/components/library/hooks/useLibraryViews";
import { LibrarySaveViewModal } from "#@/components/library/filters/LibrarySaveViewModal";

interface ManagerActionProps {
  icon: ComponentType<IconProps>;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}

function ManagerAction({
  icon: Icon,
  label,
  onClick,
  disabled = false,
  danger = false,
}: ManagerActionProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-nav-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-default disabled:opacity-40",
        danger ? "text-status-danger-text" : "text-nav-text",
      )}
      data-slot="library-mobile-view-manager-action"
    >
      <Icon size={16} aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  );
}

export interface LibraryMobileViewsManagerProps {
  opened: boolean;
  onClose: () => void;
}

/**
 * M7 "Editar" views: renames the view (through the shared save-view dialog in
 * edit mode, which can also replace the stored query), sets the default,
 * shows/hides it in the sidebar, reorders it and deletes it. Every mutation
 * goes through `useLibraryViews`.
 */
export function LibraryMobileViewsManager({
  opened,
  onClose,
}: LibraryMobileViewsManagerProps) {
  const { t } = useTranslation();
  const { query, patchQuery, isOwner } = useLibrary();
  const viewsQuery = useLibraryViews();
  const updateView = useUpdateLibraryViewMutation();
  const saveViewOrder = useSaveLibraryViewOrderMutation();
  const deleteView = useDeleteLibraryViewMutation();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editView, setEditView] = useState<LibraryView | null>(null);
  const [deleteState, setDeleteState] = useState<LibraryView | null>(null);

  const orderedViews = useMemo(
    () =>
      [...(viewsQuery.data ?? [])].sort(
        (left, right) => left.position - right.position,
      ),
    [viewsQuery.data],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- collapse the manager rows when it closes
    if (!opened) setExpandedId(null);
  }, [opened]);

  if (!isOwner) return null;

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

  const confirmDelete = () => {
    if (!deleteState) return;
    const deletedId = deleteState.id;
    deleteView.mutate(deletedId, {
      onSuccess: () => {
        if (query.view === deletedId) patchQuery({ view: undefined });
        setDeleteState(null);
      },
    });
  };

  return (
    <>
      <Modal
        opened={opened}
        onClose={onClose}
        withCloseButton={false}
        padding={0}
        breakpoints={[0.85, 1]}
        initialBreakpoint={0.85}
        styles={{
          inner: { padding: 0, alignItems: "flex-end" },
          content: {
            maxHeight: "88dvh",
            borderRadius: "20px 20px 0 0",
            background: "var(--gn-nav-surface)",
          },
          body: { padding: 0 },
        }}
      >
        <div
          className="flex w-full flex-col bg-nav-surface text-nav-text"
          data-slot="library-mobile-views-manager"
        >
          <div className="flex w-full justify-center pb-1 pt-2" aria-hidden>
            <span className="h-1 w-9 rounded-full bg-line-strong" />
          </div>

          <div className="flex w-full items-center gap-2 px-4 pb-3 pt-1">
            <h2 className="min-w-0 flex-1 text-base font-semibold">
              {t("library.views.editTitle")}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("actions.close")}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-nav-muted transition-colors hover:bg-nav-raised hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
            >
              <IconX size={18} aria-hidden />
            </button>
          </div>

          <div className="flex max-h-[calc(88dvh-4rem)] flex-col overflow-y-auto px-4 pb-7">
            <div className="overflow-clip rounded-xl border border-nav-border bg-nav-canvas">
              {orderedViews.map((view, index) => {
                const expanded = expandedId === view.id;
                const stateLabel = view.isDefault
                  ? t("library.views.defaultBadge")
                  : view.showInSidebar
                    ? t("library.views.showInSidebarAction")
                    : t("library.views.hideFromSidebar");

                return (
                  <div
                    key={view.id}
                    className="border-b border-nav-border last:border-b-0"
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? null : view.id)}
                      className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-nav-raised/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
                    >
                      <IconFilter
                        size={16}
                        aria-hidden
                        className="shrink-0 text-nav-muted"
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-sm text-nav-text">
                          {view.name}
                        </span>
                        <span className="truncate text-xs text-dimmed-1">
                          {stateLabel}
                        </span>
                      </span>
                      <IconChevronDown
                        size={16}
                        aria-hidden
                        className={cn(
                          "shrink-0 text-dimmed-1 transition-transform",
                          expanded && "rotate-180",
                        )}
                      />
                    </button>

                    {expanded ? (
                      <div className="flex flex-col gap-0.5 border-t border-nav-border px-1.5 py-1.5">
                        <ManagerAction
                          icon={IconPencil}
                          label={t("library.views.rename")}
                          onClick={() => setEditView(view)}
                        />
                        <ManagerAction
                          icon={view.isDefault ? IconStarFilled : IconStar}
                          label={
                            view.isDefault
                              ? t("library.views.unsetDefault")
                              : t("library.views.setDefault")
                          }
                          onClick={() =>
                            updateView.mutate({
                              id: view.id,
                              dto: { isDefault: !view.isDefault },
                            })
                          }
                        />
                        <ManagerAction
                          icon={view.showInSidebar ? IconEyeOff : IconEye}
                          label={
                            view.showInSidebar
                              ? t("library.views.hideFromSidebar")
                              : t("library.views.showInSidebarAction")
                          }
                          onClick={() =>
                            updateView.mutate({
                              id: view.id,
                              dto: { showInSidebar: !view.showInSidebar },
                            })
                          }
                        />
                        <ManagerAction
                          icon={IconChevronUp}
                          label={t("library.views.moveUp")}
                          disabled={index === 0}
                          onClick={() => moveView(view, -1)}
                        />
                        <ManagerAction
                          icon={IconChevronDown}
                          label={t("library.views.moveDown")}
                          disabled={index === orderedViews.length - 1}
                          onClick={() => moveView(view, 1)}
                        />
                        <ManagerAction
                          icon={IconTrash}
                          label={t("library.views.delete")}
                          danger
                          onClick={() => setDeleteState(view)}
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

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
    </>
  );
}
