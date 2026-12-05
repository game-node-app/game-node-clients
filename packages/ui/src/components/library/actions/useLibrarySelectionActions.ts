import { useCallback, useMemo } from "react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  BulkFavoriteActionDto,
  BulkStatusActionDto,
  BulkVisibilityActionDto,
} from "@repo/wrapper/server";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryBulkAction } from "#@/components/library/hooks/useLibraryBulkAction";
import type { LibraryEntryStatus } from "#@/components/library/state";
import {
  buildLibrarySelectionBulkBody,
  toLibrarySelectionFilters,
  type LibrarySelectionAction,
  type LibrarySelectionTarget,
} from "./librarySelectionBulk";

/**
 * Bulk writes of the current selection (desktop bar and mobile selection bar):
 * status, favorite and visibility. Removal uses `LibraryRemoveEntriesModal`
 * because it asks for confirmation first. Every write reports the server's
 * `changed` count and invalidates the `["library"]` root.
 */
export function useLibrarySelectionActions() {
  const { t } = useTranslation();
  const { selection, query, collectionId } = useLibrary();
  const bulkAction = useLibraryBulkAction();

  const filters = useMemo(
    () => toLibrarySelectionFilters(query, { collectionId }),
    [query, collectionId],
  );
  const target = useMemo<LibrarySelectionTarget>(
    () => ({
      entryIds: selection.entryIds,
      allMatching: selection.allMatching,
      filters,
    }),
    [selection.entryIds, selection.allMatching, filters],
  );

  const run = useCallback(
    (action: LibrarySelectionAction) => {
      bulkAction.mutate(buildLibrarySelectionBulkBody(target, action), {
        onSuccess: (result) => {
          notifications.show({
            message: t("library.notifications.updated", {
              count: result.changed,
            }),
          });
        },
      });
    },
    [bulkAction, target, t],
  );

  const changeStatus = useCallback(
    (status: LibraryEntryStatus) => {
      run({
        type: BulkStatusActionDto.type.STATUS,
        status: status as BulkStatusActionDto.status,
      });
    },
    [run],
  );

  const favorite = useCallback(() => {
    run({
      type: BulkFavoriteActionDto.type.FAVORITE,
      isFavorite: true,
    });
  }, [run]);

  const changeVisibility = useCallback(
    (visibility: LibraryVisibilityLevel) => {
      run({
        type: BulkVisibilityActionDto.type.VISIBILITY,
        visibility: visibility as BulkVisibilityActionDto.visibility,
      });
    },
    [run],
  );

  return {
    target,
    isPending: bulkAction.isPending,
    run,
    changeStatus,
    favorite,
    changeVisibility,
  };
}
