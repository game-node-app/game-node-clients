import { cn } from "#@/util";
import { useState } from "react";
import { useTranslation } from "@repo/locales";
import { IconSortDescending } from "@tabler/icons-react";
import type { CompanyDetailsResponseDto } from "@repo/wrapper/server";
import { GameView } from "#@/components/game/view/GameView";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { CompanyRoleFilter } from "./CompanyRoleFilter";
import {
  COMPANY_GAMES_PAGE_SIZE,
  useCompanyGames,
  type CompanyGameRole,
} from "../hooks/useCompanyGames";
import { toGameFigureGame } from "../util/companyFormat";

/** Games of the four preview rows (three columns) before "Ver todos". */
const MOBILE_PREVIEW_GAMES = 12;

export interface CompanyGamesCardProps {
  company: CompanyDetailsResponseDto;
  role: CompanyGameRole;
  onRoleChange: (role: CompanyGameRole) => void;
  /**
   * Opens the full games list (design E-M2 of the mobile app). Without it the
   * card expands in place, as the web design does.
   */
  onViewAll?: (role: CompanyGameRole) => void;
  className?: string;
}

/**
 * "Jogos" section: the company's eligible games in the API's "best known
 * first" order, the role filter (hidden when only one role has games), the
 * mobile four-row preview with "Ver todos os N jogos" and the incremental
 * "Carregar mais jogos" + "Mostrando X de N" of the web design.
 */
export function CompanyGamesCard({
  company,
  role,
  onRoleChange,
  onViewAll,
  className,
}: CompanyGamesCardProps) {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const [expanded, setExpanded] = useState(false);
  const anyGames = useCompanyGames(company.id, "any", COMPANY_GAMES_PAGE_SIZE);
  const gamesQuery = useCompanyGames(company.id, role, COMPANY_GAMES_PAGE_SIZE);

  const allTotal = anyGames.data?.pages[0]?.pagination.totalItems ?? 0;
  // The role counts of the details response keep the heading stable while the
  // new page of a filter change is still loading.
  const knownCount =
    role === "publisher"
      ? company.publishedCount
      : role === "developer"
        ? company.developedCount
        : allTotal;
  const total = gamesQuery.data?.pages[0]?.pagination.totalItems ?? knownCount;
  const games = gamesQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const shown = games.length;
  const hasMore = gamesQuery.hasNextPage;
  // The web shows every loaded game; mobile keeps the design's two-row
  // preview until "Ver todos os N jogos" is pressed.
  const visibleGames =
    onMobile && !expanded ? games.slice(0, MOBILE_PREVIEW_GAMES) : games;
  const figureGames = visibleGames.map(toGameFigureGame);

  if (total === 0 && !gamesQuery.isLoading) {
    return null;
  }

  const viewAll = () => {
    if (onViewAll) {
      onViewAll(role);
      return;
    }
    setExpanded(true);
  };

  const showMobileCta = onViewAll
    ? total > MOBILE_PREVIEW_GAMES
    : !expanded
      ? total > MOBILE_PREVIEW_GAMES
      : hasMore;

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-3 overflow-clip lg:gap-4 lg:rounded-2xl lg:bg-paper-0 lg:p-6",
        className,
      )}
      data-slot="company-games"
    >
      <header className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
            {t("company.games.title")}
          </h2>
          <span className="text-[13px] leading-[normal] font-medium text-dimmed-1">
            {total}
          </span>
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 text-dimmed-1 lg:flex">
          <IconSortDescending size={14} aria-hidden />
          <span className="text-[12px] leading-[normal]">
            {t("company.games.sort")}
          </span>
        </div>
        {total > MOBILE_PREVIEW_GAMES && (
          <button
            type="button"
            onClick={viewAll}
            className="shrink-0 text-[13px] font-medium text-brand lg:hidden"
            data-slot="company-games-view-all"
          >
            {t("company.games.viewAllShort")}
          </button>
        )}
      </header>

      <CompanyRoleFilter
        company={company}
        role={role}
        onRoleChange={onRoleChange}
        allTotal={allTotal}
      />

      <GameView cols={{ base: 3, sm: 4, lg: 5 }}>
        <GameView.Content items={figureGames} spacing={8} verticalSpacing={16}>
          <GameView.LoadingSkeletons
            isVisible={gamesQuery.isLoading}
            itemCount={figureGames.length}
          />
        </GameView.Content>
      </GameView>

      <div className="flex flex-col items-center gap-2.5">
        {showMobileCta && (
          <button
            type="button"
            onClick={() => {
              if (onViewAll || !expanded) {
                viewAll();
                return;
              }
              void gamesQuery.fetchNextPage();
            }}
            disabled={gamesQuery.isFetchingNextPage}
            className={cn(
              "flex h-11 w-full items-center justify-center rounded-lg border border-line bg-paper-8",
              "text-[14px] font-medium text-foreground transition-colors hover:bg-panel-raised",
              "disabled:opacity-60 lg:hidden",
            )}
            data-slot="company-games-load-more"
          >
            {!onViewAll && expanded
              ? t("company.games.loadMore")
              : t("company.games.viewAll", { count: total })}
          </button>
        )}
        {hasMore && (
          <button
            type="button"
            onClick={() => void gamesQuery.fetchNextPage()}
            disabled={gamesQuery.isFetchingNextPage}
            className={cn(
              "hidden h-11 w-full items-center justify-center rounded-lg border border-line bg-paper-8 lg:flex",
              "text-[14px] font-medium text-foreground transition-colors hover:bg-panel-raised",
              "disabled:opacity-60",
            )}
            data-slot="company-games-load-more-desktop"
          >
            {t("company.games.loadMore")}
          </button>
        )}
        {total > 0 && !gamesQuery.isLoading && (
          <p className="hidden text-[12px] leading-[normal] text-dimmed-1 lg:block">
            {hasMore
              ? t("company.games.showing", { shown, total })
              : t("company.games.showingEnd", { shown, total })}
          </p>
        )}
      </div>
    </section>
  );
}
