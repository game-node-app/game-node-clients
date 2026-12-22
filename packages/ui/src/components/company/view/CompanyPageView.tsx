import { useCallback } from "react";
import { useRouter } from "#@/util";
import { buildPresenterComponent } from "#@/context";
import {
  COMPANY_GAMES_PAGE_SIZE,
  useCompanyGames,
  type CompanyGameRole,
} from "../hooks/useCompanyGames";
import { useCompanyDetails } from "../hooks/useCompanyDetails";
import { CompanyHero } from "./CompanyHero";
import { CompanyAboutCard } from "./CompanyAboutCard";
import { CompanyGamesCard } from "./CompanyGamesCard";
import {
  CompanyDataNoteCard,
  CompanyDetailsCard,
  CompanyFranchisesCard,
  CompanySubsidiariesCard,
} from "./CompanySideColumn";
import {
  CompanyLoadError,
  CompanyNotFound,
  CompanyPageSkeleton,
} from "./CompanyStates";
import { getCompanyGameCoverUrl } from "../util/companyFormat";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import type { ApiError } from "@repo/wrapper/server";

export interface CompanyPageViewProps {
  companyId: number;
  /** Active role filter; the web page keeps it in the URL. */
  role?: CompanyGameRole;
  onRoleChange?: (role: CompanyGameRole) => void;
  /** Canonical path of the page, used by the share actions. */
  canonicalPath?: string;
  /**
   * Opens the full games list instead of expanding the card in place. The
   * mobile app uses it for the design's E-M2 screen.
   */
  onViewAllGames?: (role: CompanyGameRole) => void;
  /**
   * Hide the hero's own mobile actions; the mobile app renders them in its
   * floating media header.
   * @default true
   */
  showMobileActions?: boolean;
}

const CompanyAboutPresenter = buildPresenterComponent(
  "CompanyAbout",
  CompanyAboutCard,
);

function isNotFoundError(error: unknown) {
  return (
    typeof error === "object" &&
    error != null &&
    (error as ApiError).status === 404
  );
}

/**
 * Company page (design E-D1…E-D6 and E-M1…E-M8): hero, about, the paginated
 * games grid with the role filter and the details/franchises/subsidiaries
 * column, plus the loading, empty-data, 404 and error states.
 */
export function CompanyPageView({
  companyId,
  role = "any",
  onRoleChange,
  canonicalPath,
  onViewAllGames,
  showMobileActions = true,
}: CompanyPageViewProps) {
  const router = useRouter();
  const detailsQuery = useCompanyDetails(companyId);
  // The best-known covers feed the hero mosaic and the "Todos" count, so they
  // stay loaded while the grid is filtered by role.
  const anyGames = useCompanyGames(companyId, "any", COMPANY_GAMES_PAGE_SIZE);

  const company = detailsQuery.data;

  const goToExplore = useCallback(() => {
    void router.push("/home", { absolute: true });
  }, [router]);

  const goBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    void router.push("/home", { absolute: true });
  }, [router]);

  if (detailsQuery.isError) {
    return isNotFoundError(detailsQuery.error) ? (
      <CompanyNotFound onBack={goBack} onExplore={goToExplore} />
    ) : (
      <CompanyLoadError
        onRetry={() => void detailsQuery.refetch()}
        isRetrying={detailsQuery.isFetching}
      />
    );
  }

  if (!company) {
    return <CompanyPageSkeleton />;
  }

  const covers =
    anyGames.data?.pages
      .flatMap((page) => page.data)
      .slice(0, 10)
      .map((game) =>
        getCompanyGameCoverUrl(game.cover?.url, ImageSize.COVER_BIG),
      )
      .filter((cover): cover is string => !!cover) ?? [];

  const path = canonicalPath ?? `/company/${company.id}/${company.slug}`;

  const hasSideData =
    company.parent != null ||
    company.country != null ||
    company.startDate != null ||
    company.franchises.length > 0 ||
    company.subsidiaries.length > 0;

  return (
    <div className="flex w-full flex-col gap-4" data-slot="company-page">
      <CompanyHero
        company={company}
        covers={covers}
        canonicalPath={path}
        showMobileActions={showMobileActions}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:gap-4">
          {company.description && (
            <CompanyAboutPresenter
              description={company.description}
              companyName={company.name}
            />
          )}
          <CompanyGamesCard
            company={company}
            role={role}
            onRoleChange={onRoleChange ?? (() => undefined)}
            onViewAll={onViewAllGames}
          />
        </div>

        <aside className="flex w-full flex-col gap-3 lg:w-[360px] lg:shrink-0 lg:gap-4">
          <CompanyFranchisesCard company={company} />
          <CompanySubsidiariesCard company={company} />
          <CompanyDetailsCard company={company} />
          {!hasSideData && <CompanyDataNoteCard company={company} />}
        </aside>
      </div>
    </div>
  );
}
