import {
  CatalogPagesService,
  type CompanyDetailsResponseDto,
} from "@repo/wrapper/server";
import { useQuery } from "@tanstack/react-query";

export function getCompanyDetailsQueryKey(companyId: number | undefined) {
  return ["company", "details", companyId ?? null];
}

/**
 * Details of a company (IGDB ID): description, logo, parent and subsidiaries,
 * role counts and the derived franchises. Public and cacheable, so the web
 * page can prefetch it in `getServerSideProps` with the same key.
 */
export function useCompanyDetails(companyId: number | undefined) {
  return useQuery<CompanyDetailsResponseDto>({
    queryKey: getCompanyDetailsQueryKey(companyId),
    queryFn: () =>
      CatalogPagesService.gameCatalogPagesControllerGetCompanyDetailsV1(
        companyId!,
      ),
    enabled: companyId != null,
  });
}
