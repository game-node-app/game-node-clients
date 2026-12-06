import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BulkCollectionEntriesDto,
  BulkCollectionEntriesResponseDto,
  CollectionsEntriesService,
} from "@repo/wrapper/server";
import { createErrorNotification } from "#@/util";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";

/**
 * Owner bulk action over explicit entry ids or the current filters
 * ("select all N"). The server applies it atomically and reports how many
 * entries actually changed.
 */
export function useLibraryBulkAction() {
  const queryClient = useQueryClient();

  return useMutation<
    BulkCollectionEntriesResponseDto,
    Error,
    BulkCollectionEntriesDto
  >({
    mutationFn: (body) =>
      CollectionsEntriesService.collectionsEntriesBulkControllerApplyV1(body),
    onError: createErrorNotification,
    onSuccess: () => invalidateLibraryContentQueries(queryClient),
  });
}
