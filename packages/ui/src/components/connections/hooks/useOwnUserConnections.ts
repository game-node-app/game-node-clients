import { useQuery } from "@tanstack/react-query";
import { ConnectionsService } from "../../../../../wrapper/src/server";

/**
 * Returns the connections persisted by the current logged-in user.
 */
export function useOwnUserConnections(options?: {
  refetchOnMount?: boolean | "always";
  /** Skips the request when there is no session (signed-out views). */
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: ["connections", "own"],
    queryFn: async () => {
      return ConnectionsService.connectionsControllerFindOwnV1();
    },
    retry: 1,
    ...options,
  });
}
