import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { RecommendationService } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { createErrorNotification } from "#@/util";

/**
 * "Not now": hides the game from every picker result for 30 days. Invalidating
 * the whole picker prefix also refreshes the home daily suggestions, which
 * must not keep offering the snoozed game.
 */
export function usePickerSnooze() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation<void, Error, number>({
    mutationFn: (gameId) =>
      RecommendationService.recommendationPickerControllerSnoozeV1({ gameId }),
    onError: createErrorNotification,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["recommendation", "picker"],
      });
      notifications.show({
        color: "green",
        message: t("whatToPlay.toasts.snoozeSuccess"),
      });
    },
  });
}
