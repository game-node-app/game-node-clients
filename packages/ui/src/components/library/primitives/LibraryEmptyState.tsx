import { IconDownload, IconPlus, IconSearch } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import {
  LIBRARY_STATE_BODY_CLASS,
  LIBRARY_STATE_FRAME_CLASS,
  LIBRARY_STATE_PRIMARY_BUTTON_CLASS,
  LIBRARY_STATE_SECONDARY_BUTTON_CLASS,
  LIBRARY_STATE_TITLE_CLASS,
} from "./statesShared";

export interface LibraryEmptyStateProps {
  onImport?: () => void;
  onSearch?: () => void;
  /** Overrides the translated title. */
  title?: string;
  /** Overrides the translated body copy. */
  description?: string;
  importLabel?: string;
  searchLabel?: string;
  className?: string;
}

/**
 * Figma "Biblioteca vazia (dono)": three dashed cover slots, the empty
 * library copy and the import/search actions. The toolbar and sidebar are
 * hidden by the parent while this state is shown.
 */
export function LibraryEmptyState({
  onImport,
  onSearch,
  title,
  description,
  importLabel,
  searchLabel,
  className,
}: LibraryEmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(LIBRARY_STATE_FRAME_CLASS, "min-h-[55dvh]", className)}
      data-slot="library-empty-state"
    >
      {/* An empty shelf: three cover slots fanned like a hand of cards, the
          middle one waiting for the first game. */}
      <div className="flex items-end justify-center pb-1" aria-hidden>
        <div className="h-16 w-12 translate-x-2 translate-y-1 -rotate-[8deg] rounded-[6px] border-[1.5px] border-dashed border-line-strong" />
        <div className="z-10 flex h-[72px] w-[54px] items-center justify-center rounded-[6px] border-[1.5px] border-dashed border-dimmed-2 bg-nav-raised text-nav-muted">
          <IconPlus size={18} stroke={1.75} />
        </div>
        <div className="h-16 w-12 -translate-x-2 translate-y-1 rotate-[8deg] rounded-[6px] border-[1.5px] border-dashed border-line-strong" />
      </div>
      <p className={LIBRARY_STATE_TITLE_CLASS}>
        {title ?? t("library.states.empty.title")}
      </p>
      <p className={LIBRARY_STATE_BODY_CLASS}>
        {description ?? t("library.states.empty.description")}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onImport ? (
          <button
            type="button"
            onClick={onImport}
            className={LIBRARY_STATE_PRIMARY_BUTTON_CLASS}
          >
            <IconDownload size={16} aria-hidden />
            {importLabel ?? t("library.states.empty.import")}
          </button>
        ) : null}
        {onSearch ? (
          <button
            type="button"
            onClick={onSearch}
            className={LIBRARY_STATE_SECONDARY_BUTTON_CLASS}
          >
            <IconSearch size={16} aria-hidden />
            {searchLabel ?? t("library.states.empty.search")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
