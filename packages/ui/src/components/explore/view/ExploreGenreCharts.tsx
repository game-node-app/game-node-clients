import { Skeleton, Text, UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { Game, StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import { IconChevronRight, IconStarFilled } from "@tabler/icons-react";
import { useQueries } from "@tanstack/react-query";
import { useExploreGenres } from "#@/components/explore/hooks/useExploreGenres";
import { pickGenreCharts } from "#@/components/explore/util/genreCharts";
import { getTrendingShelfRequest } from "#@/components/explore/util/trendingShelf";
import { useNearViewport } from "#@/components/general/hooks/useNearViewport";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useGames } from "#@/components/game/hooks/useGames";
import { TrendingGamesError } from "#@/components/game/trending/TrendingGamesError";
import {
  trendingGamesOptions,
  useTrendingGames,
} from "#@/components/statistics/hooks/useTrendingGames";
import { Link } from "#@/util";

/** Deeper than what is listed, since games shown above are skipped. */
const RANKING_DEPTH = 30;

const getSourceIds = (items: { sourceId?: unknown }[] | undefined) =>
  items?.flatMap(({ sourceId }) =>
    typeof sourceId === "number" ? [sourceId] : [],
  ) ?? [];

const ChartRow = ({ game }: { game: Game }) => {
  const cover = getSafeSizedImageUrl(getCoverUrl(game), ImageSize.COVER_BIG);
  const rating =
    typeof game.aggregatedRating === "number" && game.aggregatedRating > 0
      ? (game.aggregatedRating / 20).toFixed(1)
      : undefined;

  return (
    <li>
      <Link
        href={`/game/${game.id}`}
        className={
          "group flex items-center gap-3 rounded-md no-underline focus-visible:outline-2 focus-visible:outline-focus"
        }
      >
        <img
          src={cover ?? "/img/game_placeholder.jpeg"}
          alt={""}
          loading={"lazy"}
          decoding={"async"}
          className={"h-16 w-12 shrink-0 rounded-md object-cover"}
        />
        <span className={"min-w-0 flex-1"}>
          <span
            className={
              "line-clamp-2 text-sm font-semibold text-foreground group-hover:underline"
            }
          >
            {game.name}
          </span>
          {rating && (
            <span className={"flex items-center gap-1 text-xs text-muted"}>
              <IconStarFilled
                size={11}
                color={"var(--gn-status-warning-text)"}
              />
              {rating}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
};

interface ExploreGenreChartsProps {
  period: StatisticsRankingsRequestDto.period;
  onSelectGenre: (genreId: number) => void;
}

/** A short list of games per genre, side by side. */
const ExploreGenreCharts = ({
  period,
  onSelectGenre,
}: ExploreGenreChartsProps) => {
  const { t } = useTranslation();
  const genres = useExploreGenres();
  const { ref, isNearViewport } = useNearViewport<HTMLDivElement>({
    enabled: true,
    rootMargin: "400px",
  });

  // the games of the banner above, not repeated here
  const overallQuery = useTrendingGames(getTrendingShelfRequest(period), {
    enabled: isNearViewport,
  });
  const rankingQueries = useQueries({
    queries: genres.map((genre) => ({
      ...trendingGamesOptions({
        ...getTrendingShelfRequest(period, genre.id),
        limit: RANKING_DEPTH,
      }),
      enabled: isNearViewport,
    })),
  });

  const rankingsReady =
    !!overallQuery.data &&
    rankingQueries.length > 0 &&
    rankingQueries.every((query) => !query.isPending);
  const charts = rankingsReady
    ? pickGenreCharts(
        rankingQueries.map((query) => getSourceIds(query.data?.items)),
        getSourceIds(overallQuery.data?.items),
      )
    : [];
  const gameIds = rankingsReady ? charts.flat() : undefined;
  const gamesQuery = useGames({ gameIds, relations: { cover: true } });

  const failed = rankingQueries.filter((query) => query.isError);
  const hasError =
    overallQuery.isError || gamesQuery.isError || failed.length > 0;
  const isLoading = !gamesQuery.data && !hasError;

  return (
    <div
      ref={ref}
      className={
        "grid w-full grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
      }
    >
      {hasError && (
        <div className={"col-span-full"}>
          <TrendingGamesError
            retrying={gamesQuery.isFetching || overallQuery.isFetching}
            onRetry={() => {
              void overallQuery.refetch();
              void gamesQuery.refetch();
              for (const query of failed) void query.refetch();
            }}
          />
        </div>
      )}
      {genres.map((genre, index) => {
        const games = (charts[index] ?? []).flatMap((id) => {
          const game = gamesQuery.data?.find((game) => game.id === id);
          return game ? [game] : [];
        });
        if (!isLoading && games.length === 0) return null;

        return (
          <section key={genre.id} className={"flex min-w-0 flex-col gap-3"}>
            <UnstyledButton
              onClick={() => onSelectGenre(genre.id)}
              className={
                "flex items-center justify-between gap-2 border-b border-line pb-2"
              }
              aria-label={`${t("explore.sections.seeAll")}: ${genre.name}`}
            >
              <Text fw={700} size={"lg"} className={"truncate"}>
                {genre.name}
              </Text>
              <IconChevronRight size={18} className={"shrink-0 text-muted"} />
            </UnstyledButton>
            <ul className={"m-0 flex list-none flex-col gap-3 p-0"}>
              {isLoading
                ? [0, 1, 2, 3].map((row) => <Skeleton key={row} h={64} />)
                : games.map((game) => <ChartRow key={game.id} game={game} />)}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export { ExploreGenreCharts };
