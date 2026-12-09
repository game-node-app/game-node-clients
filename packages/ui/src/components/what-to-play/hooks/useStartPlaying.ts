import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import {
  BulkStatusActionDto,
  CollectionsEntriesService,
} from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { createErrorNotification, useRouter } from "#@/util";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";

/**
 * "Start playing": flips the user's entry of the game to `playing` and opens
 * the game page.
 *
 * The owner bulk status action only touches `status` (and the timestamps it
 * implies), while `collectionsEntriesControllerCreateOrUpdate` replaces the
 * whole entry and would drop its collections, owned platforms and related
 * games. The entry id comes from the same own-entry lookup the rest of the UI
 * uses for a game.
 */
export function useStartPlaying() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { t } = useTranslation();

  return useMutation<void, Error, number>({
    mutationFn: async (gameId) => {
      const entry =
        await CollectionsEntriesService.collectionsEntriesControllerFindOwnEntryByGameIdV1(
          gameId,
        );

      await CollectionsEntriesService.collectionsEntriesBulkControllerApplyV1({
        entryIds: [entry.id],
        action: {
          type: BulkStatusActionDto.type.STATUS,
          status: BulkStatusActionDto.status.PLAYING,
        },
      });
    },
    onError: createErrorNotification,
    onSuccess: async (_, gameId) => {
      await Promise.all([
        invalidateLibraryContentQueries(queryClient),
        // The planned count changes, so the picker/daily suggestions do too.
        queryClient.invalidateQueries({
          queryKey: ["recommendation", "picker"],
        }),
      ]);
      notifications.show({
        color: "green",
        message: t("whatToPlay.toasts.startPlayingSuccess"),
      });
      void router.push(`/game/${gameId}`);
    },
  });
}
