import { IconArrowsSort, IconCheck } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useOptionalCollectionReorder } from "./LibraryCollectionReorderProvider";

export interface LibraryReorderBannerProps {
  /**
   * Also renders "Concluir" in the banner. The desktop toolbar has its own
   * "Concluir"; the mobile layout (no toolbar) relies on this one.
   */
  showDone?: boolean;
  className?: string;
}

/**
 * W6 reorder banner: the instructions, "Desfazer" (undo the last move) and,
 * when the surrounding layout has no toolbar button, "Concluir". Renders
 * nothing outside the reorder state.
 */
export function LibraryReorderBanner({
  showDone = true,
  className,
}: LibraryReorderBannerProps) {
  const { t } = useTranslation();
  const reorder = useOptionalCollectionReorder();

  if (reorder == null) return null;

  const doneDisabled = reorder.isLoading || reorder.isError || reorder.isSaving;

  return (
    <div
      className={cn(
        "flex w-full flex-wrap items-center gap-x-2.5 gap-y-2 rounded-md border border-brand bg-brand-tint px-3.5 py-2.5",
        className,
      )}
      data-slot="library-reorder-banner"
    >
      <IconArrowsSort size={16} className="shrink-0 text-brand" aria-hidden />
      <p className="min-w-0 flex-1 text-sm text-nav-text">
        {t("library.reorder.banner")}
      </p>
      <button
        type="button"
        onClick={reorder.undo}
        disabled={!reorder.canUndo}
        className="shrink-0 rounded-sm px-1 text-sm font-semibold text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:text-dimmed-1 disabled:hover:text-dimmed-1"
      >
        {t("library.reorder.undo")}
      </button>
      {showDone ? (
        <button
          type="button"
          onClick={reorder.save}
          disabled={doneDisabled}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand px-3 text-sm font-medium text-brand-filled-text transition-colors hover:bg-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60"
        >
          <IconCheck size={16} aria-hidden />
          {reorder.isSaving
            ? t("library.reorder.saving")
            : t("library.reorder.done")}
        </button>
      ) : null}
    </div>
  );
}
