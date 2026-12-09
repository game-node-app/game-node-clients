import React, { useCallback, useRef, useState } from "react";
import { Stack, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { FindAllPlaytimeFiltersDto, Game } from "@repo/wrapper/server";
import { buildPresenterComponent } from "#@/context";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import type { HomeViewProps } from "#@/components/home/HomeView";
import { usePlaytimeForUser } from "#@/components/playtime/hooks/usePlaytimeForUser";
import { useRecommendations } from "#@/components/recommendation/hook/useRecommendations";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { ConsoleGameRow } from "./ConsoleGameRow";
import { ConsoleReviewRow } from "./ConsoleReviewRow";
import { useGameBackdrop } from "./useGameBackdrop";
import classes from "./ConsoleHome.module.css";

type RowProps = {
  onFocusGame: (game: Game, seed?: boolean) => void;
  autoplay?: boolean;
  scrollButtons?: boolean;
};

const RecentlyPlayedRow = ({
  userId,
  fallback,
  ...others
}: RowProps & { userId: string; fallback: React.ReactNode }) => {
  const { t } = useTranslation();
  const playtimeQuery = usePlaytimeForUser({
    userId,
    period: FindAllPlaytimeFiltersDto.period.ALL,
    orderBy: { lastPlayedDate: "DESC" },
    limit: 10,
  });
  const gameIds = playtimeQuery.data?.data.map((playtime) => playtime.gameId);

  // no synced playtime yet: the hero still needs a row
  if (playtimeQuery.isError || gameIds?.length === 0) return fallback;

  return (
    <ConsoleGameRow
      title={t("profile.recent.recentlyPlayed")}
      gameIds={gameIds && Array.from(new Set(gameIds))}
      {...others}
    />
  );
};

const RecommendedRow = (props: RowProps) => {
  const { t } = useTranslation();
  const recommendationsQuery = useRecommendations("played", 10);

  return (
    <ConsoleGameRow
      title={t("recommendation.basedOnPlayed")}
      gameIds={
        recommendationsQuery.isError ? [] : recommendationsQuery.data?.gameIds
      }
      {...props}
    />
  );
};

// Resolved through the presenter registry so a theme screen pack can override
// them; the empty fallback keeps the console pack independent from the default
// release/blog implementations (the experience pack always provides these).
const HomeReleasesPresenter = buildPresenterComponent(
  "HomeReleases",
  () => null,
);
const RecentBlogPostsPresenter = buildPresenterComponent(
  "RecentBlogPostsCarousel",
  () => null,
);

const HeroTrendingRow = ({
  onFocusGame,
  autoplay,
  scrollButtons,
}: RowProps) => {
  const { t } = useTranslation();
  const trendingQuery = useTrendingGames({
    ...DEFAULT_SEARCH_TRENDING_GAMES_DTO,
    limit: 10,
  });
  const trendingGameIds = trendingQuery.isError
    ? []
    : trendingQuery.data?.items
        .map((item) => item.sourceId)
        .filter((id): id is number => typeof id === "number");

  return (
    <ConsoleGameRow
      title={t("home.trendingGames")}
      gameIds={trendingGameIds}
      onFocusGame={onFocusGame}
      autoplay={autoplay}
      scrollButtons={scrollButtons}
    />
  );
};

/** Focus and backdrop state shared by the hero and the rows below it. */
const useHeroFocus = () => {
  const [focused, setFocused] = useState<Game>();
  // last game the hero focused
  const focusedIdRef = useRef<number | undefined>(undefined);
  // same breakpoint as the hero's mobile height: there the games sit at the bottom of the art
  const isCompact = useMediaQuery("(max-width: 61.99em)", false);
  // A row finishing its seed does not override a game the user already focused.
  const onFocusGame = useCallback((game: Game, seed?: boolean) => {
    if (seed && focusedIdRef.current != null) return;
    focusedIdRef.current = game.id;
    setFocused(game);
  }, []);

  const backdrop =
    useGameBackdrop(focused) ??
    (focused
      ? getSizedImageUrl(getCoverUrl(focused), ImageSize.FULL_HD)
      : undefined);

  return { focused, onFocusGame, isCompact, backdrop };
};

type HeroFocus = ReturnType<typeof useHeroFocus>;

const HeroSection = ({
  hero,
  search,
}: {
  hero: HeroFocus;
  search?: React.ReactNode;
}) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const { focused, backdrop, onFocusGame, isCompact } = hero;

  return (
    <section className={classes.hero} data-console-hero>
      <div className={classes.media} aria-hidden>
        {backdrop && (
          <div
            className={classes.backdrop}
            style={
              {
                "--console-artwork": `url(${backdrop})`,
              } as React.CSSProperties
            }
          >
            <img
              className={classes.backdropImage}
              data-console-backdrop
              src={backdrop}
              alt=""
            />
          </div>
        )}
      </div>
      <Title order={2} className={classes.focusedTitle}>
        {focused?.name ?? <>&nbsp;</>}
      </Title>
      {userId ? (
        <RecentlyPlayedRow
          userId={userId}
          onFocusGame={onFocusGame}
          fallback={
            <HeroTrendingRow
              onFocusGame={onFocusGame}
              autoplay={isCompact}
              scrollButtons
            />
          }
          autoplay={isCompact}
          scrollButtons
        />
      ) : (
        <HeroTrendingRow
          onFocusGame={onFocusGame}
          autoplay={isCompact}
          scrollButtons
        />
      )}
      {search && (
        <section
          className={classes.search}
          data-console-search
          aria-label={t("console.search.title")}
        >
          {search}
        </section>
      )}
    </section>
  );
};

/**
 * Stand-alone hero (focused game art, title, first row and `search`
 * under it) for pages that are not the console home, e.g. the default GameNode
 * home. The page needs to be a query container (`container-type: inline-size`).
 */
const ConsoleHero = ({ search }: { search?: React.ReactNode }) => {
  const hero = useHeroFocus();

  return <HeroSection hero={hero} search={search} />;
};

/**
 * Console home used by every theme with the `console` experience: the focused
 * game's art fills the hero behind horizontal rows of tiles. The per-theme look
 * comes from tokens and CSS Modules; the screen pack can restyle the same
 * `data-console-*` hooks.
 *
 * `search` sits under the hero row so searching starts in the first viewport.
 * Releases and the blog section come from their presenters (so a theme screen
 * pack can override them); `captures` follows the trending reviews row and
 * `extras` keeps platform-only sections such as events and activities. The
 * rest of `children` is intentionally not rendered: the console composition
 * replaces those sections instead of duplicating them.
 */
const ConsoleHome = ({ search, extras, captures }: HomeViewProps) => {
  const userId = useUserId();
  const hero = useHeroFocus();

  return (
    <Stack className={classes.home} data-console-home>
      <HeroSection hero={hero} search={search} />
      {userId && (
        <HeroTrendingRow onFocusGame={hero.onFocusGame} scrollButtons />
      )}
      {userId && <RecommendedRow onFocusGame={hero.onFocusGame} />}
      <ConsoleReviewRow />
      {captures}
      <HomeReleasesPresenter />
      <RecentBlogPostsPresenter />
      {extras}
    </Stack>
  );
};

export { ConsoleHero, ConsoleHome };
