import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { LibraryFilterChip } from "./LibraryFilterChip";
import {
  LIBRARY_STATE_BODY_CLASS,
  LIBRARY_STATE_FRAME_CLASS,
  LIBRARY_STATE_SECONDARY_BUTTON_CLASS,
  LIBRARY_STATE_TITLE_CLASS,
} from "./statesShared";
import type { LibraryNoResultsChip } from "./types";

export interface LibraryNoResultsStateProps {
  /** One chip per active filter group; each chip removes only its group. */
  chips?: LibraryNoResultsChip[];
  onClear?: () => void;
  title?: string;
  description?: string;
  clearLabel?: string;
  className?: string;
}

/**
 * Figma "Nenhum resultado": the active filters as removable chips and a
 * single action to clear every filter.
 */
export function LibraryNoResultsState({
  chips = [],
  onClear,
  title,
  description,
  clearLabel,
  className,
}: LibraryNoResultsStateProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(LIBRARY_STATE_FRAME_CLASS, className)}
      data-slot="library-no-results-state"
    >
      <p className={LIBRARY_STATE_TITLE_CLASS}>
        {title ?? t("library.states.noResults.title")}
      </p>
      <p className={LIBRARY_STATE_BODY_CLASS}>
        {description ?? t("library.states.noResults.description")}
      </p>
      {chips.length > 0 ? (
        <div className="flex max-w-[340px] flex-wrap items-center justify-center gap-1.5">
          {chips.map((chip) => (
            <LibraryFilterChip
              key={chip.key}
              label={chip.label}
              value={chip.value}
              onRemove={chip.onRemove}
              compact
            />
          ))}
        </div>
      ) : null}
      {onClear ? (
        <button
          type="button"
          onClick={onClear}
          className={LIBRARY_STATE_SECONDARY_BUTTON_CLASS}
        >
          {clearLabel ?? t("library.states.noResults.clear")}
        </button>
      ) : null}
    </div>
  );
}
