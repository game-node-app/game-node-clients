import { useQuery, UseQueryResult } from "@tanstack/react-query";
import {
  GameRelatedGamesResponseDto,
  GameRepositoryService,
} from "@repo/wrapper/server";

export function useRelatedGames(
  gameId: number | undefined,
): UseQueryResult<GameRelatedGamesResponseDto> {
  return useQuery<GameRelatedGamesResponseDto>({
    queryKey: ["game", "related", gameId],
    queryFn: () =>
      GameRepositoryService.gameRepositoryControllerGetRelatedGamesV1(gameId!),
    staleTime: 5 * 60 * 1000,
    enabled: !!gameId,
  });
}
