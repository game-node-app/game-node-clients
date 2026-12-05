import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  CollectionsEntriesOrderingService,
} from "@repo/wrapper/server";
import { createErrorNotification } from "#@/util";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";

export interface SaveCollectionOrderVariables {
  collectionId: string;
  /** Every current entry id of the collection, in the wanted order. */
  entryIds: string[];
}

/**
 * Saves a collection's complete custom order in one PUT. A `409` means the
 * collection changed under the reorder session: callers keep the reorder mode,
 * show the warning from `isConflict`, and the library is reloaded so the
 * server order is the new starting point.
 */
export function useSaveCollectionOrder() {
  const queryClient = useQueryClient();
  const [isConflict, setIsConflict] = useState(false);

  const mutation = useMutation({
    mutationFn: ({ collectionId, entryIds }: SaveCollectionOrderVariables) =>
      CollectionsEntriesOrderingService.collectionsOrderingControllerSaveCollectionOrderV1(
        collectionId,
        { entryIds },
      ),
    onMutate: () => {
      setIsConflict(false);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setIsConflict(true);
        void invalidateLibraryContentQueries(queryClient);
        return;
      }

      createErrorNotification(error);
    },
    onSuccess: () => {
      setIsConflict(false);
      return invalidateLibraryContentQueries(queryClient);
    },
  });

  return {
    ...mutation,
    isConflict,
    resetConflict: () => setIsConflict(false),
  };
}
