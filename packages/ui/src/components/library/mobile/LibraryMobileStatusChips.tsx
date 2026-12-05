import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { getLibraryStatusLabelKey } from "#@/components/library/primitives/types";
import { LibraryStatusDot } from "#@/components/library/primitives/LibraryStatusDot";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state/libraryQuery";

export interface LibraryMobileStatusChipsProps {
  className?: string;
}

/**
 * M1 scrollable status chips: "Todos" plus the five statuses with the summary
 * counts. A chip applies a single status filter; tapping the active status (or
 * "Todos") clears it. The active chip is inverted (text token as background).
 */
export function LibraryMobileStatusChips({
  className,
}: LibraryMobileStatusChipsProps) {
  const { t } = useTranslation();
  const { query, patchQuery, librarySummary } = useLibrary();

  const countFor = (status: LibraryEntryStatus) =>
    librarySummary?.statuses?.find((facet) => facet.value === status)?.count ??
    0;

  const allCount =
    query.scope === "favorites"
      ? (librarySummary?.favorites ?? 0)
      : (librarySummary?.total ?? 0);
  const allActive = query.status.length === 0;

  return (
    <div
      role="group"
      aria-label={t("library.rail.statusGroup")}
      className={cn(
        "flex w-full items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
      data-slot="library-mobile-status-chips"
    >
      <button
        type="button"
        aria-pressed={allActive}
        onClick={() => patchQuery({ status: [] })}
        className={cn(
          CHIP_CLASS,
          allActive
            ? "border-transparent bg-nav-text text-nav-canvas"
            : "border-nav-border bg-nav-surface text-nav-text hover:bg-nav-raised",
        )}
        data-slot="library-mobile-status-chip"
        data-active={allActive || undefined}
      >
        <span className="whitespace-nowrap font-medium">
          {t("library.mobile.all")}
        </span>
        <span
          className={cn(
            "tabular-nums",
            allActive ? "opacity-60" : "text-dimmed-1",
          )}
        >
          {allCount}
        </span>
      </button>

      {LIBRARY_ENTRY_STATUSES.map((status) => {
        const active = query.status.length === 1 && query.status[0] === status;

        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            onClick={() => patchQuery({ status: active ? [] : [status] })}
            className={cn(
              CHIP_CLASS,
              active
                ? "border-transparent bg-nav-text text-nav-canvas"
                : "border-nav-border bg-nav-surface text-nav-text hover:bg-nav-raised",
            )}
            data-slot="library-mobile-status-chip"
            data-status={status}
            data-active={active || undefined}
          >
            <LibraryStatusDot status={status} size={6} />
            <span className="whitespace-nowrap font-medium">
              {t(getLibraryStatusLabelKey(status))}
            </span>
            <span
              className={cn(
                "tabular-nums",
                active ? "opacity-60" : "text-dimmed-1",
              )}
            >
              {countFor(status)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const CHIP_CLASS =
  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60";
