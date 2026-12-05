import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import { filterVisibleCollections } from "#@/components/library/util/filterVisibleCollections";

export interface LibraryMobileSegmentProps {
  className?: string;
}

/**
 * M1 "Jogos · <n>" / "Coleções · <n>" segment. The active segment lives in the
 * URL (`tab=collections`), so back/forward and shared links reproduce it.
 * Counts come from the API summary (games) and the visible collection list.
 */
export function LibraryMobileSegment({ className }: LibraryMobileSegmentProps) {
  const { t } = useTranslation();
  const { ownerId, isOwner, query, patchQuery, librarySummary } = useLibrary();
  const libraryQuery = useUserLibrary(ownerId);
  const collections =
    filterVisibleCollections(libraryQuery.data?.collections, isOwner) ?? [];

  const collectionsActive = query.tab === "collections";

  return (
    <div
      role="tablist"
      aria-label={t("library.mobile.title")}
      className={cn(
        "flex w-full gap-0.5 rounded-[10px] border border-nav-border bg-nav-surface p-[3px]",
        className,
      )}
      data-slot="library-mobile-segment"
    >
      <button
        type="button"
        role="tab"
        aria-selected={!collectionsActive}
        onClick={() => patchQuery({ tab: undefined })}
        className={cn(
          "min-w-0 flex-1 rounded-lg py-[7px] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
          !collectionsActive
            ? "bg-nav-raised text-nav-text"
            : "text-dimmed-1 hover:text-nav-text",
        )}
      >
        <span className="block truncate">
          {t("library.mobile.segmentGames", {
            count: librarySummary?.total ?? 0,
          })}
        </span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={collectionsActive}
        onClick={() => patchQuery({ tab: "collections" })}
        className={cn(
          "min-w-0 flex-1 rounded-lg py-[7px] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
          collectionsActive
            ? "bg-nav-raised text-nav-text"
            : "text-dimmed-1 hover:text-nav-text",
        )}
      >
        <span className="block truncate">
          {t("library.mobile.segmentCollections", {
            count: collections.length,
          })}
        </span>
      </button>
    </div>
  );
}
