import {
  CatalogPagesService,
  type CatalogGamesPaginatedResponseDto,
} from "@repo/wrapper/server";
import { useInfiniteQuery } from "@tanstack/react-query";

/** Role filter of the company games list (`any` = developer or publisher). */
export type CompanyGameRole = "any" | "developer" | "publisher";

/**
 * Games per fetch on the company page: four rows of the five-column web grid,
 * also four mobile rows of the overview preview. The mobile list screen uses
 * its own twenty per page.
 */
export const COMPANY_GAMES_PAGE_SIZE = 20;

export function getCompanyGamesQueryKey(
  companyId: number | undefined,
  role: CompanyGameRole,
  pageSize: number,
) {
  return ["company", "games", companyId ?? null, role, pageSize];
}

/**
 * Pages of a company's eligible games, in the API's "best known first" order.
 * The infinite query keeps the loaded pages on screen while the role filter
 * changes only through a new query key.
 */
export function useCompanyGames(
  companyId: number | undefined,
  role: CompanyGameRole,
  pageSize: number = COMPANY_GAMES_PAGE_SIZE,
) {
  return useInfiniteQuery<CatalogGamesPaginatedResponseDto>({
    queryKey: getCompanyGamesQueryKey(companyId, role, pageSize),
    queryFn: ({ pageParam }) =>
      CatalogPagesService.gameCatalogPagesControllerGetCompanyGamesV1(
        companyId!,
        role,
        pageParam as number,
        pageSize,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.pagination.hasNextPage ? pages.length * pageSize : undefined,
    enabled: companyId != null,
  });
}
