import { Group, Skeleton, Text, UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import { IconChevronRight } from "@tabler/icons-react";
import { FeaturedGame } from "#@/components/explore/shelf/FeaturedGame";
import { ShelfRail } from "#@/components/explore/shelf/ShelfRail";
import {
  getTrendingShelfRequest,
  TRENDING_SHELF_RELATIONS,
} from "#@/components/explore/util/trendingShelf";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { useNearViewport } from "#@/components/general/hooks/useNearViewport";
import { GameGridItem } from "#@/components/game/figure/GameGridItem";
import { useGames } from "#@/components/game/hooks/useGames";
import { TrendingGamesError } from "#@/components/game/trending/TrendingGamesError";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { cn } from "#@/util";

interface TrendingShelfProps {
  title: string;
  period: StatisticsRankingsRequestDto.period;
  /** Genre id; omit for the overall ranking. */
  genreId?: number;
  /**
   * The overall Top shelf: spans the screen and draws the rank number over each
   * cover.
   */
  ranked?: boolean;
  onSeeAll?: () => void;
}

const TrendingShelf = ({
  title,
  period,
  genreId,
  ranked,
  onSeeAll,
}: TrendingShelfProps) => {
  const { t } = useTranslation();

  // The overall Top shelf is above the fold and hydrates with the page; each
  // genre shelf only asks for its rankings once it is about to be seen, which
  // stops /explore/games from firing every ranking and repository read at once.
  const { ref: sectionRef, isNearViewport } = useNearViewport<HTMLElement>({
    enabled: !ranked,
    rootMargin: "400px",
  });

  const trendingQuery = useTrendingGames(
    getTrendingShelfRequest(period, genreId),
    { enabled: isNearViewport },
  );

  const gameIds = trendingQuery.data?.items.flatMap(({ sourceId }) =>
    typeof sourceId === "number" ? [sourceId] : [],
  );

  const gamesQuery = useGames({
    gameIds,
    relations: TRENDING_SHELF_RELATIONS,
  });

  const games = gameIds?.flatMap((id, index) => {
    const game = gamesQuery.data?.find((game) => game.id === id);
    return game ? [{ game, rank: index + 1 }] : [];
  });

  // A deferred shelf renders its skeleton: the requests have not started yet,
  // so it reserves the height instead of collapsing (no layout shift). Cached
  // shelves skip it, so going back finds the page at its previous height and
  // the restored scroll position still points at the same games.
  const isDeferred = !isNearViewport && !trendingQuery.data;
  const isLoading =
    isDeferred || trendingQuery.isLoading || gamesQuery.isLoading;
  const hasError = trendingQuery.isError || gamesQuery.isError;
  const hasGames = !!games?.length;

  // Non-ranked shelves vanish when empty, but a failed request is never silent.
  if (!ranked && !isLoading && !hasGames && !hasError) return null;

  const featured = games?.[0];
  const rest = games?.slice(1);
  // On wide screens the ranked rail stretches its cards to fill the row
  // (never below the md width, so narrower containers still scroll).
  const cardWidth = ranked
    ? "w-32 md:w-40 2xl:w-auto 2xl:min-w-40 2xl:max-w-72 2xl:flex-1"
    : "w-28 md:w-32";

  return (
    <section ref={sectionRef} className={"flex w-full min-w-0 flex-col gap-3"}>
      <Group justify={"space-between"} wrap={"nowrap"}>
        <Text fw={700} size={"lg"} className={"truncate"}>
          {title}
        </Text>
        {onSeeAll && !!gameIds?.length && (
          <UnstyledButton
            onClick={onSeeAll}
            className={"flex shrink-0 items-center gap-0.5 text-sm text-dimmed"}
            aria-label={`${t("explore.sections.seeAll")}: ${title}`}
          >
            {t("explore.sections.seeAll")}
            <IconChevronRight size={16} />
          </UnstyledButton>
        )}
      </Group>
      {hasError && (
        <TrendingGamesError
          retrying={trendingQuery.isFetching || gamesQuery.isFetching}
          onRetry={() =>
            trendingQuery.isError
              ? trendingQuery.refetch()
              : gamesQuery.refetch()
          }
        />
      )}
      {ranked && !isLoading && !hasError && !hasGames && (
        <CenteredErrorMessage message={t("game.search.noGamesFound")} />
      )}
      {isLoading && (
        <Skeleton
          className={cn(
            "aspect-[4/3] w-full rounded-xl sm:aspect-video",
            ranked
              ? "lg:aspect-[21/8] 2xl:aspect-[3/1] 3xl:aspect-[4/1]"
              : "lg:aspect-[4/3] xl:aspect-[3/2] 2xl:aspect-video 3xl:aspect-[2/1]",
          )}
          h={"auto"}
        />
      )}
      {featured && (
        <FeaturedGame
          game={featured.game}
          label={t("home.trendingRank", { rank: featured.rank })}
          wide={ranked}
        />
      )}
      <ShelfRail>
        {isLoading &&
          Array.from({ length: 4 }, (_, i) => (
            <Skeleton
              key={i}
              className={cn("shrink-0 aspect-[264/354]", cardWidth)}
              h={"auto"}
            />
          ))}
        {rest?.map(({ game, rank }) => (
          <div
            key={game.id}
            className={cn("relative shrink-0 snap-start", cardWidth)}
          >
            <div className="relative">
              <GameGridItem game={game} />
              {ranked && (
                <span className="pointer-events-none absolute bottom-2 left-2 rounded-sm bg-media-content-scrim px-2 py-1 text-3xl font-black leading-none tabular-nums text-media">
                  {rank}
                </span>
              )}
            </div>
            <Text size={"xs"} fw={500} lineClamp={2} mt={4}>
              {game.name}
            </Text>
          </div>
        ))}
      </ShelfRail>
    </section>
  );
};

export { TrendingShelf };
