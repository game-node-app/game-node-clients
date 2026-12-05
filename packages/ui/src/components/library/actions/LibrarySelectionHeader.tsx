import { useTranslation } from "@repo/locales";
import { IconX } from "@tabler/icons-react";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { cn } from "#@/util";
import { getLibrarySelectionCount } from "./librarySelectionBulk";
import { useLibraryMatchingTotal } from "./useLibraryMatchingTotal";
import { useLibrarySelectionBodyClass } from "./useLibrarySelectionBodyClass";

export interface LibrarySelectionHeaderProps {
  className?: string;
  /** Server total matching the current filters, for "Selecionar todos". */
  matchingTotal?: number;
}

/**
 * Mobile selection header (Figma M4): replaces the library top bar while a
 * selection exists with "<n> selecionados", "Selecionar todos" and the close
 * action. Also applies the body class that hides the app tab bar.
 */
export function LibrarySelectionHeader({
  className,
  matchingTotal,
}: LibrarySelectionHeaderProps) {
  const { t } = useTranslation();
  const {
    isOwner,
    selection,
    selectionMode,
    setSelectionMode,
    selectAllMatching,
  } = useLibrary();
  const total = useLibraryMatchingTotal(matchingTotal, selectionMode);
  useLibrarySelectionBodyClass(selectionMode);

  if (!isOwner || !selectionMode) return null;

  const count = getLibrarySelectionCount(selection, total);
  const canSelectAll = !selection.allMatching && total != null && total > count;

  return (
    <header
      className={cn(
        "flex h-14 w-full items-center gap-2 bg-nav-raised pl-1 pr-4",
        className,
      )}
      data-slot="library-selection-header"
    >
      <button
        type="button"
        aria-label={t("library.selection.exit")}
        onClick={() => setSelectionMode(false)}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-nav-text hover:bg-nav-surface"
      >
        <IconX size={20} aria-hidden />
      </button>
      <p
        className="min-w-0 flex-1 truncate text-base font-semibold text-nav-text"
        aria-live="polite"
      >
        {t("library.selection.count", { count })}
      </p>
      {canSelectAll ? (
        <button
          type="button"
          className="shrink-0 text-sm font-medium text-brand"
          onClick={selectAllMatching}
          data-slot="library-selection-select-all"
        >
          {t("library.selection.selectAll")}
        </button>
      ) : selection.allMatching ? (
        <span className="shrink-0 text-xs font-medium text-brand">
          {t("library.bulk.allSelected", { count })}
        </span>
      ) : null}
    </header>
  );
}
