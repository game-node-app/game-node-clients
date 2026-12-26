import { useQuery } from "@tanstack/react-query";
import { ConnectionsService } from "../../../../../wrapper/src/server";
import { ConnectionCreateDto } from "../../../../../wrapper/src/server";
export function useOwnUserConnectionByType(type: ConnectionCreateDto.type) {
  return useQuery({
    queryKey: ["connections", "own", type],
    queryFn: async () => {
      return ConnectionsService.connectionsControllerFindOwnByTypeV1(type);
    },
    retry: 1,
  });
}
