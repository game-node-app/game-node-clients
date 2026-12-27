import {
  FindGamesByCollectionTypeRequestDto,
  type FindGamesByCollectionTypeResponseDto,
  GameRepositoryService,
} from "@repo/wrapper/server";
import { type QueryMeta, useQuery } from "@tanstack/react-query";

export function useGamesByCollectionType(
  dto: FindGamesByCollectionTypeRequestDto,
  options: { meta?: QueryMeta; enabled?: boolean } = {},
) {
  return useQuery({
    meta: options.meta,
    enabled: options.enabled,
    queryKey: [
      "game",
      "all",
      "collectionType",
      dto.collectionType,
      dto.from ?? null,
      dto.to ?? null,
      dto.offset,
      dto.limit,
      dto.relations,
    ],
    queryFn: async (): Promise<FindGamesByCollectionTypeResponseDto> => {
      return GameRepositoryService.gameRepositoryControllerGetGameIdsByCollectionTypeV1(
        dto,
      );
    },
  });
}
