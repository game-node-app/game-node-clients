import { useTranslation } from "@repo/locales";
import { Game, StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import { IconArrowRight, IconStarFilled } from "@tabler/icons-react";
import { useState } from "react";
import {
  getTrendingShelfRequest,
  TRENDING_SHELF_RELATIONS,
} from "#@/components/explore/util/trendingShelf";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { useMediaQueryValue } from "#@/components/general/hooks/useMediaQueryValue";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useGames } from "#@/components/game/hooks/useGames";
import { TrendingGamesError } from "#@/components/game/trending/TrendingGamesError";
import { HomeV5HeroRow } from "#@/components/home/v5/hero/HomeV5HeroRow";
// same banner as the signed-in home: art, scrims and cover row
import classes from "#@/components/home/v5/hero/HomeV5Hero.module.css";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";
import { cn, Link } from "#@/util";

interface ExploreHeroProps {
  period: StatisticsRankingsRequestDto.period;
  /** Opens the full overall ranking. */
  onSeeAll: () => void;
}

/** The overall top games as a full-bleed banner; a cover switches the focus. */
const ExploreHero = ({ period, onSeeAll }: ExploreHeroProps) => {
  const { t } = useTranslation();
  const layout = useMediaQueryValue("(max-width: 47.99em)", false)
    ? "mobile"
    : "web";

  const trendingQuery = useTrendingGames(getTrendingShelfRequest(period));
  const gameIds =
    trendingQuery.data?.items.flatMap(({ sourceId }) =>
      typeof sourceId === "number" ? [sourceId] : [],
    ) ?? [];
  const gamesQuery = useGames({
    gameIds,
    relations: TRENDING_SHELF_RELATIONS,
  });

  const [focusedId, setFocusedId] = useState<number>();
  const games = gameIds.flatMap((id) => {
    const game = gamesQuery.data?.find((game) => game.id === id);
    return game ? [game] : [];
  });
  // a new period can drop the focused game: fall back to the first one
  const focused: Game | undefined =
    games.find((game) => game.id === focusedId) ?? games[0];

  if (trendingQuery.isError || gamesQuery.isError) {
    return (
      <TrendingGamesError
        retrying={trendingQuery.isFetching || gamesQuery.isFetching}
        onRetry={() =>
          trendingQuery.isError
            ? void trendingQuery.refetch()
            : void gamesQuery.refetch()
        }
      />
    );
  }

  const isLoading = trendingQuery.isLoading || gamesQuery.isLoading;
  if (!isLoading && !focused) {
    return <CenteredErrorMessage message={t("game.search.noGamesFound")} />;
  }

  const getBackdrop = (size: ImageSize) =>
    focused
      ? (getGameArtUrl(focused, size) ??
        getSizedImageUrl(getCoverUrl(focused), size))
      : undefined;
  const backdrop = getBackdrop(ImageSize.FULL_HD);
  const genres = focused?.genres
    ?.map((genre) => genre.name)
    .filter(Boolean)
    .slice(0, 2)
    .join(" · ");
  const rating =
    typeof focused?.aggregatedRating === "number" &&
    focused.aggregatedRating > 0
      ? (focused.aggregatedRating / 20).toFixed(1)
      : undefined;

  return (
    <section className={classes.hero} data-layout={layout}>
      <div className={classes.media} aria-hidden>
        {backdrop && (
          <div key={backdrop} className={classes.backdrop} data-animate>
            <picture>
              <source
                media="(max-width: 600px)"
                srcSet={getBackdrop(ImageSize.SCREENSHOT_BIG)}
              />
              <img
                className={classes.backdropImage}
                src={backdrop}
                alt={""}
                fetchPriority={"high"}
              />
            </picture>
          </div>
        )}
        <div className={classes.verticalScrim} />
        <div className={classes.vignette} />
      </div>

      <div className={cn(classes.content, "media-ink")}>
        <div className={classes.titleBlock}>
          <button
            type={"button"}
            className={cn(classes.eyebrow, "border-0 bg-transparent p-0")}
            onClick={onSeeAll}
            aria-label={`${t("explore.sections.seeAll")}: ${t("explore.sections.topOverall")}`}
          >
            {t("explore.sections.topOverall")} ·{" "}
            {t("explore.sections.seeAll")}
          </button>
          <h2 className={classes.title} title={focused?.name}>
            {focused?.name ?? "\u00a0"}
          </h2>
          <p className={cn(classes.meta, "flex items-center gap-2")}>
            <span className={"truncate"}>{genres || "\u00a0"}</span>
            {rating && (
              <span className={"flex shrink-0 items-center gap-0.5"}>
                <IconStarFilled
                  size={12}
                  color={"var(--gn-status-warning-text)"}
                />
                {rating}
              </span>
            )}
          </p>
          {layout === "web" && (
            // always two lines tall, so the button does not move between games
            <p className={"m-0 line-clamp-2 h-10 max-w-xl text-sm leading-5"}>
              {focused?.summary}
            </p>
          )}
        </div>
        {focused && (
          <Link
            href={`/game/${focused.id}`}
            className={
              "inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-[18px] text-[13px] font-bold text-accent-contrast no-underline"
            }
          >
            {t("home.trendingViewGame")}
            <IconArrowRight size={16} aria-hidden />
          </Link>
        )}
        <HomeV5HeroRow
          gameIds={gameIds}
          focusedId={focused?.id}
          onFocusGame={(game) => setFocusedId(game.id)}
          layout={layout}
          isLoading={isLoading}
        />
      </div>
    </section>
  );
};

export { ExploreHero };
