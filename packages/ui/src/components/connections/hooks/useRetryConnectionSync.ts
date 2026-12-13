import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ConnectionsService } from "../../../../../wrapper/src/server";
import type { UserConnectionDto } from "@repo/wrapper/server";
import { createErrorNotification } from "#@/util";

/**
 * Asks the server to sync a connection again after a failed one
 * (`POST /v1/connections/own/:type/sync`). Every connection query is
 * refreshed, so the failed state clears wherever it is shown.
 */
export function useRetryConnectionSync() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (type: UserConnectionDto.type) =>
      ConnectionsService.connectionsControllerRetrySyncV1(type),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["connections"] });
    },
    onError: createErrorNotification,
  });
}
