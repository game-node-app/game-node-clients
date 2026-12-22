import { useMemo } from "react";
import { useTranslation } from "@repo/locales";
import { StatisticsRankingsRequestDto, type Game } from "@repo/wrapper/server";
import { IconStarFilled } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useGames } from "#@/components/game/hooks/useGames";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useOwnEntriesForGames } from "#@/components/library/hooks/useOwnEntriesForGames";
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
import { formatHomeV5Score, pickHomeV5Trending } from "./mainModel";

const MOBILE_LIMIT = 6;

export interface HomeV5TrendingProps {
  layout: V5Layout;
  /** The hero already shows trending as fallback, so the section hides. */
  hidden?: boolean;
}

interface TrendingRatingProps {
  gameId: number;
  variant: "spotlight" | "cover" | "mobile";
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
        variant === "spotlight"
          ? "text-[13px] font-semibold text-media-muted"
          : variant === "cover"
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

function TrendingArtwork({
  game,
  className,
}: {
  game: Game;
  className?: string;
}) {
  const artwork = game.artworks?.[0]?.url;
  const backdrop = getSafeSizedImageUrl(artwork, ImageSize.SCREENSHOT_BIG_2X);
  const cover = useGameCoverImage(game, ImageSize.COVER_BIG_2X);
  const src = backdrop ?? cover.src ?? GAME_COVER_PLACEHOLDER;

  return (
    <img
      src={src}
      alt={""}
      loading={"lazy"}
      decoding={"async"}
      className={className}
    />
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

function TrendingSpotlight({
  game,
  inLibrary,
}: {
  game: Game;
  inLibrary: boolean;
}) {
  const { t } = useTranslation();

  return (
    <Link
      href={`/game/${game.id}`}
      data-slot="home-v5-trending-spotlight"
      className={
        "group relative flex h-[256px] min-w-0 flex-1 overflow-hidden rounded-xl border border-solid border-line no-underline"
      }
    >
      <TrendingArtwork
        game={game}
        className={
          "absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
        }
      />
      <div
        aria-hidden
        className={
          "pointer-events-none absolute inset-0 bg-gradient-to-b from-media-scrim/15 via-media-scrim/65 to-media-scrim/[0.94]"
        }
      />
      <div
        className={"absolute inset-x-[17px] bottom-5 flex items-end gap-3.5"}
      >
        <TrendingCover
          game={game}
          className={"h-[88px] w-[66px] shrink-0 rounded-sm"}
        />
        <div className={"flex min-w-0 flex-col items-start gap-[5px]"}>
          <p
            className={
              "m-0 max-w-full truncate text-[18px] font-bold leading-[1.25] text-media"
            }
          >
            {game.name}
          </p>
          <div className={"flex items-center gap-1.5"}>
            <TrendingRating gameId={game.id} variant={"spotlight"} />
          </div>
          {inLibrary && (
            <span
              className={
                "inline-flex items-start rounded-full bg-media-scrim/75 px-2 py-[3px] text-[12px] font-medium leading-[1.42] whitespace-nowrap text-media"
              }
            >
              {t("home.v5.main.trending.inLibrary")}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function TrendingCoverTileWeb({ game }: { game: Game }) {
  const genre = game.genres?.[0]?.name;

  return (
    <Link
      href={`/game/${game.id}`}
      data-slot="home-v5-trending-cover"
      className={
        // The last cover gives way on narrow columns (tablets, small laptops) so
        // the spotlight keeps room for its title.
        "group flex w-[156px] shrink-0 flex-col gap-[7px] no-underline [@container(max-width:759px)]:last:hidden"
      }
    >
      <div
        className={"h-[209px] w-[156px] overflow-hidden rounded-sm bg-paper-3"}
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
 * "Em alta esta semana" (main column of every V5 screen). Web draws one large
 * spotlight tile plus the tier's cover tiles; mobile draws a horizontal cover
 * row. Hidden when the page passes `hidden` (the hero already shows trending)
 * or when the trending read fails or is empty.
 */
export function HomeV5Trending({
  layout,
  hidden = false,
}: HomeV5TrendingProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const wideTier = useV5WideTier();
  const mobile = layout === "mobile";
  const signedIn = !!userId;
  const webCoverCount = V5_WIDE_LIMITS[wideTier].trendingCovers;

  const trendingQuery = useTrendingGames(
    {
      offset: 0,
      limit: mobile ? MOBILE_LIMIT : webCoverCount + 1,
      criteria: {},
      period: StatisticsRankingsRequestDto.period.WEEK,
    },
    { enabled: !hidden },
  );

  const entries = trendingQuery.data?.items ?? [];
  const { featured, covers } = pickHomeV5Trending(
    entries,
    mobile ? 0 : 1,
    mobile ? MOBILE_LIMIT : webCoverCount,
  );
  const visibleIds = [...featured, ...covers]
    .map((entry) => entry.sourceId)
    .filter((id): id is number => typeof id === "number");

  const gamesQuery = useGames(
    {
      gameIds: visibleIds.length > 0 ? visibleIds : undefined,
      relations: { cover: true, artworks: true, genres: true },
    },
    false,
  );
  const gamesById = useMemo(
    () => new Map((gamesQuery.data ?? []).map((game) => [game.id, game])),
    [gamesQuery.data],
  );

  const ownEntries = useOwnEntriesForGames(visibleIds, {
    enabled: signedIn && !hidden,
  });

  if (hidden || trendingQuery.isError || gamesQuery.isError) {
    return null;
  }

  if (trendingQuery.isLoading || gamesQuery.isLoading) {
    return null;
  }

  const spotlightGame = featured
    .map((entry) => gamesById.get(entry.sourceId as number))
    .find((game): game is Game => game != undefined);
  const coverGames = covers
    .map((entry) => gamesById.get(entry.sourceId as number))
    .filter((game): game is Game => game != undefined);

  if (!spotlightGame && coverGames.length === 0) {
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
          {spotlightGame && (
            <TrendingSpotlight
              game={spotlightGame}
              inLibrary={ownEntries.entriesByGameId.has(spotlightGame.id)}
            />
          )}
          {coverGames.map((game) => (
            <TrendingCoverTileWeb key={game.id} game={game} />
          ))}
        </div>
      )}
    </section>
  );
}
