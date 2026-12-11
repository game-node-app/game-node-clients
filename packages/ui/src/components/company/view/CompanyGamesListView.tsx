import { useEffect, useRef } from "react";
import { useTranslation } from "@repo/locales";
import type { CompanyDetailsResponseDto } from "@repo/wrapper/server";
import { GameView } from "#@/components/game/view/GameView";
import { CompanyRoleFilter } from "./CompanyRoleFilter";
import {
  useCompanyGames,
  type CompanyGameRole,
} from "../hooks/useCompanyGames";
import { toGameFigureGame } from "../util/companyFormat";

/** Mobile lists load twenty games per page (design E-M2). */
export const COMPANY_GAMES_LIST_PAGE_SIZE = 20;

export interface CompanyGamesListViewProps {
  company: CompanyDetailsResponseDto;
  role: CompanyGameRole;
  onRoleChange: (role: CompanyGameRole) => void;
  className?: string;
}

/**
 * Full games list of the company (design E-M2): role filter, the "N jogos ·
 * mais conhecidos primeiro" caption, the 3-column grid and infinite scroll in
 * pages of twenty. Used by the mobile app; the web keeps the incremental card.
 */
export function CompanyGamesListView({
  company,
  role,
  onRoleChange,
  className,
}: CompanyGamesListViewProps) {
  const { t } = useTranslation();
  const gamesQuery = useCompanyGames(
    company.id,
    role,
    COMPANY_GAMES_LIST_PAGE_SIZE,
  );
  // The "Todos" tab count needs the unfiltered total; one item is enough and
  // it is cached for the overview card at another page size.
  const anyGames = useCompanyGames(company.id, "any", 1);
  const allTotal =
    anyGames.data?.pages[0]?.pagination.totalItems ??
    company.developedCount + company.publishedCount;

  const games = gamesQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const total = gamesQuery.data?.pages[0]?.pagination.totalItems ?? 0;
  const hasNextPage = gamesQuery.hasNextPage;
  const isFetchingNextPage = gamesQuery.isFetchingNextPage;

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (!hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some((entry) => entry.isIntersecting) &&
          !isFetchingNextPage
        ) {
          void gamesQuery.fetchNextPage();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, games.length, gamesQuery]);

  const figureGames = games.map(toGameFigureGame);

  return (
    <div
      className={`flex w-full flex-col gap-3 ${className ?? ""}`}
      data-slot="company-games-list"
    >
      <CompanyRoleFilter
        company={company}
        role={role}
        onRoleChange={onRoleChange}
        allTotal={allTotal}
      />

      <p
        className="text-[12px] leading-[normal] text-dimmed-1"
        data-slot="company-games-list-caption"
      >
        {t("company.games.listCaption", { count: total })}
      </p>

      <GameView cols={{ base: 3, sm: 4, lg: 5 }}>
        <GameView.Content items={figureGames} spacing={8} verticalSpacing={16}>
          <GameView.LoadingSkeletons
            isVisible={gamesQuery.isLoading || isFetchingNextPage}
            itemCount={figureGames.length}
          />
        </GameView.Content>
      </GameView>

      {/* Infinite scroll sentinel (design E-M2). */}
      <div ref={sentinelRef} aria-hidden className="h-px w-full" />
    </div>
  );
}
