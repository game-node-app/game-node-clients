import { useMemo } from "react";
import { useTranslation } from "@repo/locales";
import { StatisticsRankingsRequestDto, type Game } from "@repo/wrapper/server";
import { IconStarFilled } from "@tabler/icons-react";
import { useGames } from "#@/components/game/hooks/useGames";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { cn, Link } from "#@/util";
import {
  V5_SECTION_CONTENT_GAP,
  V5_WIDE_LIMITS,
  V5SectionHeader,
  useV5WideTier,
  type V5Layout,
} from "../shared";
import { formatHomeV5Score } from "./mainModel";

const MOBILE_LIMIT = 6;

export interface HomeV5TrendingProps {
  layout: V5Layout;
  /** The hero already shows trending as fallback, so the section hides. */
  hidden?: boolean;
}

interface TrendingRatingProps {
  gameId: number;
  variant: "cover" | "mobile";
}

/** `★ 4,9` from the game's review score (hidden when it has no reviews). */
function TrendingRating({ gameId, variant }: TrendingRatingProps) {
  const { i18n } = useTranslation();
  const scoreQuery = useReviewsScore(gameId);
  const total = scoreQuery.data?.distribution?.total ?? 0;
  const score = formatHomeV5Score(scoreQuery.data?.median, i18n.language);

  if (total === 0 || score == null) return null;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 leading-[1.42] whitespace-nowrap",
        variant === "cover"
          ? "text-[12px] font-semibold text-subtle"
          : "text-[12px] font-normal text-subtle",
      )}
    >
      <IconStarFilled
        size={12}
        className={"shrink-0 text-brand-5"}
        aria-hidden
      />
      {score}
    </span>
  );
}

function TrendingCover({
  game,
  className,
}: {
  game: Game;
  className?: string;
}) {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  return (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      onError={onError}
      alt={""}
      loading={"lazy"}
      decoding={"async"}
      className={cn("object-cover", className)}
    />
  );
}

function TrendingCoverTileWeb({ game }: { game: Game }) {
  const genre = game.genres?.[0]?.name;

  return (
    <Link
      href={`/game/${game.id}`}
      data-slot="home-v5-trending-cover"
      className={
        // Covers share the row; narrow columns (tablets, small laptops) keep four.
        "group flex min-w-0 max-w-[220px] flex-1 flex-col gap-[7px] no-underline [@container(max-width:759px)]:[&:nth-child(n+5)]:hidden"
      }
    >
      <div
        className={"aspect-[3/4] w-full overflow-hidden rounded-sm bg-paper-3"}
      >
        <TrendingCover
          game={game}
          className={
            "h-full w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
          }
        />
      </div>
      <div className={"flex w-full items-center justify-between gap-2"}>
        <p
          className={
            "m-0 min-w-0 truncate text-[13px] font-medium leading-[1.42] text-foreground"
          }
        >
          {game.name}
        </p>
        <TrendingRating gameId={game.id} variant={"cover"} />
      </div>
      {genre && (
        <p className={"m-0 truncate text-[12px] leading-[1.42] text-subtle"}>
          {genre}
        </p>
      )}
    </Link>
  );
}

function TrendingCoverTileMobile({ game }: { game: Game }) {
  return (
    <Link
      href={`/game/${game.id}`}
      data-slot="home-v5-trending-cover"
      className={"group flex w-[124px] shrink-0 flex-col gap-1.5 no-underline"}
    >
      <div
        className={"h-[165px] w-[124px] overflow-hidden rounded-lg bg-paper-3"}
      >
        <TrendingCover
          game={game}
          className={
            "h-full w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
          }
        />
      </div>
      <p
        className={
          "m-0 w-full truncate text-[13px] font-medium leading-[1.4] text-foreground"
        }
      >
        {game.name}
      </p>
      <TrendingRating gameId={game.id} variant={"mobile"} />
    </Link>
  );
}

/**
 * "Em alta esta semana" (main column of every V5 screen). Web draws one row of
 * equal covers, as many as the width tier takes; mobile a horizontal cover row. Hidden when the page passes `hidden` (the hero already shows trending)
 * or when the trending read fails or is empty.
 */
export function HomeV5Trending({
  layout,
  hidden = false,
}: HomeV5TrendingProps) {
  const { t } = useTranslation();
  const wideTier = useV5WideTier();
  const mobile = layout === "mobile";
  const webCoverCount = V5_WIDE_LIMITS[wideTier].trendingCovers;

  const trendingQuery = useTrendingGames(
    {
      offset: 0,
      limit: mobile ? MOBILE_LIMIT : webCoverCount,
      criteria: {},
      period: StatisticsRankingsRequestDto.period.WEEK,
    },
    { enabled: !hidden },
  );

  const visibleIds = (trendingQuery.data?.items ?? [])
    .slice(0, mobile ? MOBILE_LIMIT : webCoverCount)
    .map((entry) => entry.sourceId)
    .filter((id): id is number => typeof id === "number");

  const gamesQuery = useGames(
    {
      gameIds: visibleIds.length > 0 ? visibleIds : undefined,
      relations: { cover: true, genres: true },
    },
    false,
  );
  const gamesById = useMemo(
    () => new Map((gamesQuery.data ?? []).map((game) => [game.id, game])),
    [gamesQuery.data],
  );

  if (hidden || trendingQuery.isError || gamesQuery.isError) {
    return null;
  }

  if (trendingQuery.isLoading || gamesQuery.isLoading) {
    return null;
  }

  const coverGames = visibleIds
    .map((id) => gamesById.get(id))
    .filter((game): game is Game => game != undefined);

  if (coverGames.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={t("home.v5.main.trending.title")}
      data-slot="home-v5-trending"
      className={cn(
        "flex w-full flex-col overflow-hidden",
        V5_SECTION_CONTENT_GAP[layout],
      )}
    >
      <V5SectionHeader
        title={t("home.v5.main.trending.title")}
        layout={layout}
        actions={[
          {
            label: mobile
              ? t("home.v5.main.trending.exploreMobile")
              : t("home.v5.main.trending.exploreWeb"),
            href: "/explore/games",
          },
        ]}
      />

      {mobile ? (
        <div
          className={
            "flex w-full items-start gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          }
        >
          {coverGames.map((game) => (
            <TrendingCoverTileMobile key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div
          className={
            "flex w-full items-start gap-4 overflow-hidden [container-type:inline-size]"
          }
        >
          {coverGames.map((game) => (
            <TrendingCoverTileWeb key={game.id} game={game} />
          ))}
        </div>
      )}
    </section>
  );
}
