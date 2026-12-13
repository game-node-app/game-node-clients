import { useQuery, UseQueryResult } from "@tanstack/react-query";
import {
  GameRelatedGamesResponseDto,
  GameRepositoryService,
} from "@repo/wrapper/server";

export interface UseRelatedGamesOptions {
  /** Keeps the read off until the caller needs it (e.g. a footer section). */
  enabled?: boolean;
}

export function useRelatedGames(
  gameId: number | undefined,
  options?: UseRelatedGamesOptions,
): UseQueryResult<GameRelatedGamesResponseDto> {
  return useQuery<GameRelatedGamesResponseDto>({
    queryKey: ["game", "related", gameId],
    queryFn: () =>
      GameRepositoryService.gameRepositoryControllerGetRelatedGamesV1(gameId!),
    staleTime: 5 * 60 * 1000,
    enabled: (options?.enabled ?? true) && !!gameId,
  });
}
