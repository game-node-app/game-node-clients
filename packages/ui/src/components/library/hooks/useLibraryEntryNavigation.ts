import { useCallback } from "react";
import { useTranslation } from "@repo/locales";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { useCollection } from "#@/components/collection/hooks/useCollection";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { saveLibraryEntryNavContext } from "#@/components/library/state/libraryEntryNavigation";
import { useRouter } from "#@/util";

export interface LibraryEntryNavigationCounts {
  /** Ids currently loaded in the listing, in display order. */
  entryIds: string[];
  /** Total entries matching the listing. */
  totalCount: number;
}

/**
 * Navigates from a cover/row to the entry page
 * (`/library/:userId/collection/entry/:id`) after saving the listing context
 * (`LibraryEntryNavContext`): where "back" goes, its label, the loaded ids and
 * the scroll offset. The entry page reads it for the back link, the position
 * ("3 of 30") and the previous/next shortcuts, and the listing restores the
 * scroll when the viewer comes back.
 *
 * One click has one destination (Figma §05 W7′): the game panel only opens
 * from the explicit Quick Edit actions (`E`, Space, the cover menu or the quick
 * actions sheet), never from a plain click.
 */
export function useLibraryEntryNavigation() {
  const router = useRouter();
  const { t } = useTranslation();
  const { ownerId, collectionId, query } = useLibrary();
  const collectionQuery = useCollection(collectionId);
  const collectionName = collectionQuery.data?.name;
  const status =
    query.status.length === 1 && query.status[0] != null
      ? query.status[0]
      : undefined;
  const statusLabel =
    status != null ? t(`library.status.${status}`) : undefined;
  const queryString = router.query.toString();
  const backHref = `${router.pathname}${queryString.length > 0 ? `?${queryString}` : ""}`;
  const backLabel =
    collectionName ?? statusLabel ?? t("library.entryPage.allGames");

  return useCallback(
    (
      entry: Pick<CollectionEntryListItemDto, "id">,
      counts: LibraryEntryNavigationCounts,
    ) => {
      saveLibraryEntryNavContext({
        ownerId,
        collectionId,
        backLabel,
        backHref,
        entryIds: counts.entryIds,
        totalCount: counts.totalCount,
        scrollY: typeof window !== "undefined" ? window.scrollY : undefined,
        savedAt: Date.now(),
      });

      void router.push(`/library/${ownerId}/collection/entry/${entry.id}`);
    },
    [backHref, backLabel, collectionId, ownerId, router],
  );
}
