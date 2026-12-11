import {
  CatalogPagesService,
  type CatalogGamesPaginatedResponseDto,
  type FranchiseDetailsResponseDto,
} from "@repo/wrapper/server";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

export function getFranchiseDetailsQueryKey(franchiseId: number | undefined) {
  return ["franchise", "details", franchiseId ?? null];
}

export function getFranchiseGamesQueryKey(
  franchiseId: number | undefined,
  pageSize: number,
) {
  return ["franchise", "games", franchiseId ?? null, pageSize];
}

/** Details of a franchise (IGDB ID): name, slug, game count and IGDB link. */
export function useFranchiseDetails(franchiseId: number | undefined) {
  return useQuery<FranchiseDetailsResponseDto>({
    queryKey: getFranchiseDetailsQueryKey(franchiseId),
    queryFn: () =>
      CatalogPagesService.gameCatalogPagesControllerGetFranchiseDetailsV1(
        franchiseId!,
      ),
    enabled: franchiseId != null,
  });
}

/** Pages of a franchise's eligible games, in the API's "best known first" order. */
export function useFranchiseGames(
  franchiseId: number | undefined,
  pageSize: number = 10,
) {
  return useInfiniteQuery<CatalogGamesPaginatedResponseDto>({
    queryKey: getFranchiseGamesQueryKey(franchiseId, pageSize),
    queryFn: ({ pageParam }) =>
      CatalogPagesService.gameCatalogPagesControllerGetFranchiseGamesV1(
        franchiseId!,
        pageParam as number,
        pageSize,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.pagination.hasNextPage ? pages.length * pageSize : undefined,
    enabled: franchiseId != null,
  });
}
