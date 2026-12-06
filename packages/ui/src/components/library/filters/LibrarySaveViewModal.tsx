import { useEffect, useMemo, useRef, useState } from "react";
import { IconX } from "@tabler/icons-react";
import { getDefaultZIndex, Switch, TextInput } from "@mantine/core";
import type { LibraryView } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import {
  useCreateLibraryViewMutation,
  useUpdateLibraryViewMutation,
} from "#@/components/library/hooks/useLibraryViews";
import {
  getActiveLibraryFilterChips,
  parseLibraryQuery,
  sanitizeSavedViewQuery,
  serializeLibraryQuery,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";
import { getLibrarySortOption } from "#@/components/library/state/presets";
import { cn, getErrorMessage, Modal } from "#@/util";
import { formatLibraryFilterChips } from "./formatFilterChips";
import { useLibraryFilterSourceData } from "./useLibraryFilterSourceData";

/**
 * "Salvar visão" dialog (design.md §1 filters/, Figma W7 save view).
 *
 * Renders the name input (1–80), the "Esta visão guarda" chips, "Mostrar na
 * barra lateral" (default on) and "Abrir a biblioteca nesta visão"; saving
 * posts `sanitizeSavedViewQuery(serializeLibraryQuery(query))` and marks the
 * created view active. Server errors keep the dialog open.
 */
export interface LibrarySaveViewModalProps {
  opened: boolean;
  onClose: () => void;
  /** Query to save; defaults to the current context query. */
  query?: LibraryQuery;
  onSaved?: (view: LibraryView) => void;
  /**
   * Edit mode: rename the view / replace its query with `query` (sidebar and
   * mobile view management). Omitted = create a new view.
   */
  view?: LibraryView;
}

interface SaveViewSwitchRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SaveViewSwitchRow({
  label,
  hint,
  checked,
  onChange,
}: SaveViewSwitchRowProps) {
  return (
    <div className="flex w-full items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm text-nav-text">{label}</span>
        {hint ? <span className="text-xs text-dimmed-1">{hint}</span> : null}
      </div>
      <Switch
        size="sm"
        color="brand"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        aria-label={label}
      />
    </div>
  );
}

export function LibrarySaveViewModal({
  opened,
  onClose,
  query: queryProp,
  onSaved,
  view,
}: LibrarySaveViewModalProps) {
  const { t } = useTranslation();
  const { query: contextQuery, applyView } = useLibrary();
  const source = useLibraryFilterSourceData();

  const currentQuery = queryProp ?? contextQuery;
  const [name, setName] = useState("");
  const [showInSidebar, setShowInSidebar] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [updateWithCurrent, setUpdateWithCurrent] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const createMutation = useCreateLibraryViewMutation();
  const updateMutation = useUpdateLibraryViewMutation();
  const resetCreate = createMutation.reset;
  const resetUpdate = updateMutation.reset;
  const [nameTouched, setNameTouched] = useState(false);
  const wasOpened = useRef(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  /** Chips describe what the view stores: the stored query or the current one. */
  const effectiveQuery = useMemo<LibraryQuery>(() => {
    if (view && !updateWithCurrent) {
      return parseLibraryQuery(new URLSearchParams(view.query));
    }
    return currentQuery;
  }, [view, updateWithCurrent, currentQuery]);

  const chipTexts = useMemo(() => {
    const names = {
      platformNames: new Map(
        source.platforms.map((platform) => [platform.id, platform.name]),
      ),
      genreNames: new Map(source.genres.map((genre) => [genre.id, genre.name])),
      collectionNames: new Map(
        source.collections.map((collection) => [
          collection.id,
          collection.name,
        ]),
      ),
    };
    const filterChips = formatLibraryFilterChips(
      getActiveLibraryFilterChips(effectiveQuery),
      names,
      t,
    );
    const searchChip = effectiveQuery.search.trim()
      ? [
          {
            key: "search",
            label: t("library.chips.labels.search"),
            value: effectiveQuery.search.trim(),
          },
        ]
      : [];
    const sortChip = {
      key: "sort",
      label: t("library.sort.title"),
      value: `${t(getLibrarySortOption(effectiveQuery.sort).labelKey as never)} ${
        effectiveQuery.dir === "asc" ? "↑" : "↓"
      }`,
    };
    const layoutChip = {
      key: "layout",
      label: t("library.display.layout"),
      value: t(`library.display.${effectiveQuery.layout}`),
    };
    const groupChip = effectiveQuery.group
      ? [
          {
            key: "group",
            label: t("library.group.title"),
            value: t(`library.group.keys.${effectiveQuery.group}`),
          },
        ]
      : [];

    return [...searchChip, ...filterChips, ...groupChip, sortChip, layoutChip];
  }, [effectiveQuery, source, t]);

  const suggestedName = useMemo(() => {
    return chipTexts
      .filter((chip) => chip.key !== "sort" && chip.key !== "layout")
      .map((chip) => chip.value)
      .join(" · ")
      .slice(0, 80);
  }, [chipTexts]);

  // Reset the form when the dialog opens; later loading of option names may
  // still fill the suggested name, but never overwrite a typed one.
  useEffect(() => {
    if (!opened) {
      wasOpened.current = false;
      return;
    }
    if (wasOpened.current) return;
    wasOpened.current = true;
    resetCreate();
    resetUpdate();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the form when the dialog opens
    setName(view?.name ?? "");
    setShowInSidebar(view?.showInSidebar ?? true);
    setIsDefault(view?.isDefault ?? false);
    setUpdateWithCurrent(false);
    setNameError(undefined);
    setNameTouched(view != null);
  }, [opened, view, resetCreate, resetUpdate]);

  useEffect(() => {
    if (!opened || view || nameTouched || name.length > 0) return;
    if (suggestedName.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill the suggested name once options load
    setName(suggestedName);
  }, [opened, view, nameTouched, name, suggestedName]);

  const serializedQuery = useMemo(
    () => sanitizeSavedViewQuery(serializeLibraryQuery(effectiveQuery)),
    [effectiveQuery],
  );

  const isPending = createMutation.isPending || updateMutation.isPending;
  const mutationError = createMutation.error ?? updateMutation.error;
  const errorMessage = mutationError ? getErrorMessage(mutationError) : "";

  const handleSubmit = () => {
    const trimmedName = name.trim();
    if (trimmedName.length === 0 || trimmedName.length > 80) {
      setNameError(t("library.views.errorName"));
      return;
    }

    if (view) {
      updateMutation.mutate(
        {
          id: view.id,
          dto: {
            name: trimmedName,
            showInSidebar,
            isDefault,
            ...(updateWithCurrent ? { query: serializedQuery } : {}),
          },
        },
        {
          onSuccess: (updated) => {
            if (updateWithCurrent && contextQuery.view === view.id) {
              applyView(updated);
            }
            onSaved?.(updated);
            onClose();
          },
        },
      );
      return;
    }

    createMutation.mutate(
      {
        name: trimmedName,
        query: serializedQuery,
        showInSidebar,
        isDefault,
      },
      {
        onSuccess: (created) => {
          // The spec: a newly saved view becomes the active view.
          applyView(created);
          onSaved?.(created);
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      size={420}
      centered
      // Opened from the filters popover (z-index 300) and from menus; keep the
      // dialog and its overlay above them instead of at the default modal layer.
      zIndex={getDefaultZIndex("overlay")}
      // A menu that opened the dialog (sidebar "Rename") returns focus to its
      // target once it closes, after the focus trap ran: take it back.
      onEnterTransitionEnd={() => {
        const input = nameInputRef.current;
        const dialog = input?.closest('[role="dialog"]');
        if (input && !dialog?.contains(document.activeElement)) input.focus();
      }}
      breakpoints={[0.85, 1]}
      initialBreakpoint={1}
      expandToScroll
      styles={{
        content: {
          background: "var(--gn-nav-raised)",
          border: "1px solid var(--gn-line-strong)",
        },
      }}
    >
      <div
        className="flex w-full flex-col gap-4 bg-nav-raised p-5 text-nav-text"
        data-slot="library-save-view-modal"
      >
        <div className="flex w-full items-center gap-2">
          <h2 className="min-w-0 flex-1 text-base font-semibold">
            {t("library.views.saveTitle")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("actions.close")}
            className="flex size-7 shrink-0 items-center justify-center rounded text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          >
            <IconX size={16} aria-hidden />
          </button>
        </div>

        <TextInput
          ref={nameInputRef}
          label={t("library.views.name")}
          placeholder={t("library.views.namePlaceholder")}
          value={name}
          onChange={(event) => {
            setName(event.currentTarget.value);
            setNameTouched(true);
            if (nameError) setNameError(undefined);
          }}
          error={nameError}
          maxLength={80}
          // The modal's focus trap focuses [data-autofocus], not autoFocus.
          data-autofocus
          classNames={{
            label: "mb-1.5 text-xs font-medium text-nav-muted",
            input:
              "h-9 rounded-lg border-nav-border bg-nav-canvas text-sm text-nav-text placeholder:text-dimmed-1 focus:border-brand",
          }}
          data-slot="library-save-view-name"
        />

        <div className="flex w-full flex-col gap-2">
          <p className="text-xs font-medium text-nav-muted">
            {t("library.views.summary")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {chipTexts.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-nav-border bg-nav-surface px-2.5 py-1 text-xs font-medium text-nav-muted"
                data-slot="library-save-view-chip"
              >
                <span className="shrink-0">{chip.label}:</span>
                <span className="min-w-0 truncate">{chip.value}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex w-full flex-col gap-3">
          <SaveViewSwitchRow
            label={t("library.views.showInSidebar")}
            hint={t("library.views.showInSidebarHint")}
            checked={showInSidebar}
            onChange={setShowInSidebar}
          />
          <SaveViewSwitchRow
            label={t("library.views.openAsDefault")}
            checked={isDefault}
            onChange={setIsDefault}
          />
          {view ? (
            <SaveViewSwitchRow
              label={t("library.views.update")}
              hint={t("library.views.updateHint")}
              checked={updateWithCurrent}
              onChange={setUpdateWithCurrent}
            />
          ) : null}
        </div>

        {mutationError ? (
          <p
            role="alert"
            className="text-sm text-status-danger-text"
            data-slot="library-save-view-error"
          >
            {errorMessage || t("library.views.errorSave")}
          </p>
        ) : null}

        <div className="flex w-full items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded px-4 text-sm font-medium text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
          >
            {t("library.views.cancel")}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className={cn(
              "inline-flex h-9 items-center justify-center rounded bg-brand px-4 text-sm font-semibold text-brand-filled-text transition-colors hover:bg-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-default disabled:opacity-60",
            )}
            data-slot="library-save-view-submit"
          >
            {view ? t("library.views.saveChanges") : t("library.views.create")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
