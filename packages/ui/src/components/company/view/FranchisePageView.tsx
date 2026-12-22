import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { IconSortDescending } from "@tabler/icons-react";
import type { ApiError } from "@repo/wrapper/server";
import { useFranchiseDetails, useFranchiseGames } from "../hooks/useFranchise";
import { FranchiseHero } from "./FranchiseHero";
import { GameView } from "#@/components/game/view/GameView";
import {
  CompanyLoadError,
  CompanyNotFound,
  CompanyPageSkeleton,
} from "./CompanyStates";
import {
  getCompanyGameCoverUrl,
  toGameFigureGame,
} from "../util/companyFormat";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { useRouter } from "#@/util";

export interface FranchisePageViewProps {
  franchiseId: number;
  canonicalPath?: string;
  /** The server already knows the franchise does not exist. */
  missing?: boolean;
  /** Hide the hero's own mobile actions (the app header renders them). */
  showMobileActions?: boolean;
}

// Four rows of five on the web grid, so a single fetch fills the panel.
const PAGE_SIZE = 20;

/**
 * Franchise page, built from the company page's components: hero with the
 * franchise's own covers, its games in the API order and the same loading, 404
 * and error states.
 */
export function FranchisePageView({
  franchiseId,
  canonicalPath,
  missing = false,
  showMobileActions = true,
}: FranchisePageViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const detailsQuery = useFranchiseDetails(franchiseId);
  const gamesQuery = useFranchiseGames(franchiseId, PAGE_SIZE);
  const franchise = detailsQuery.data;

  const goToExplore = () => void router.push("/home", { absolute: true });
  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    void router.push("/home", { absolute: true });
  };

  if (missing) {
    return (
      <CompanyNotFound
        onBack={goBack}
        onExplore={goToExplore}
        title={t("franchise.notFound.title")}
        description={t("franchise.notFound.description")}
      />
    );
  }

  if (detailsQuery.isError) {
    const status = (detailsQuery.error as ApiError | null)?.status;
    return status === 404 ? (
      <CompanyNotFound
        onBack={goBack}
        onExplore={goToExplore}
        title={t("franchise.notFound.title")}
        description={t("franchise.notFound.description")}
      />
    ) : (
      <CompanyLoadError
        onRetry={() => void detailsQuery.refetch()}
        isRetrying={detailsQuery.isFetching}
        title={t("franchise.error.title")}
        description={t("franchise.error.description")}
      />
    );
  }

  if (!franchise) return <CompanyPageSkeleton />;

  const games = gamesQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const total =
    gamesQuery.data?.pages[0]?.pagination.totalItems ?? franchise.gameCount;
  const covers = games
    .slice(0, 10)
    .map((game) => getCompanyGameCoverUrl(game.cover?.url, ImageSize.COVER_BIG))
    .filter((cover): cover is string => !!cover);

  return (
    <div className="flex w-full flex-col gap-4" data-slot="franchise-page">
      <FranchiseHero
        franchise={franchise}
        covers={covers}
        canonicalPath={
          canonicalPath ?? `/franchise/${franchise.id}/${franchise.slug}`
        }
        showMobileActions={showMobileActions}
      />

      <section
        className="flex w-full flex-col gap-3 overflow-clip lg:gap-4 lg:rounded-2xl lg:bg-paper-0 lg:p-6"
        data-slot="franchise-games"
      >
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
              {t("company.games.title")}
            </h2>
            <span className="text-[13px] leading-[normal] font-medium text-dimmed-1">
              {total}
            </span>
          </div>
          <div className="hidden items-center gap-1.5 text-dimmed-1 lg:flex">
            <IconSortDescending size={14} aria-hidden />
            <span className="text-[12px] leading-[normal]">
              {t("company.games.sort")}
            </span>
          </div>
        </header>

        <GameView cols={{ base: 3, sm: 4, lg: 5 }}>
          <GameView.Content
            items={games.map(toGameFigureGame)}
            spacing={8}
            verticalSpacing={16}
          >
            <GameView.LoadingSkeletons
              isVisible={gamesQuery.isLoading}
              itemCount={games.length}
            />
          </GameView.Content>
        </GameView>

        <div className="flex flex-col items-center gap-2.5">
          {gamesQuery.hasNextPage && (
            <button
              type="button"
              onClick={() => void gamesQuery.fetchNextPage()}
              disabled={gamesQuery.isFetchingNextPage}
              className={cn(
                "flex h-11 w-full items-center justify-center rounded-lg border border-line bg-paper-8",
                "text-[14px] font-medium text-foreground transition-colors hover:bg-panel-raised disabled:opacity-60",
              )}
            >
              {t("company.games.loadMore")}
            </button>
          )}
          {total > 0 && !gamesQuery.isLoading && (
            <p className="hidden text-[12px] leading-[normal] text-dimmed-1 lg:block">
              {gamesQuery.hasNextPage
                ? t("company.games.showing", { shown: games.length, total })
                : t("company.games.showingEnd", { shown: games.length, total })}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
