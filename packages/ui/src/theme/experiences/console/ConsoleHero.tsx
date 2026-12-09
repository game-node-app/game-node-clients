import React, { useCallback, useEffect, useRef, useState } from "react";
import { Title } from "@mantine/core";
import { useMediaQuery, useReducedMotion } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { FindAllPlaytimeFiltersDto, Game } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useGame } from "#@/components/game/hooks/useGame";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import { usePlaytimeForUser } from "#@/components/playtime/hooks/usePlaytimeForUser";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { ConsoleGameRow } from "./ConsoleGameRow";
import { getGameArtUrl } from "./gameArt";
import classes from "./ConsoleHero.module.css";

// hovering a tile shows its art first; the trailer only replaces it once the focus settles
const TRAILER_DELAY_MS = 3000;
const TRAILER_START_S = 30;

const TrailerFrame = ({
  videoId,
  title,
}: {
  videoId: string;
  title?: string;
}) => {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const send = (message: object) =>
      frame?.contentWindow?.postMessage(JSON.stringify(message), "*");
    // loop=1 needs a playlist (prev/next buttons) and restarting after the end flashes the pause bezel,
    // so seek back to the start point just before the end, while still playing
    let duration = 0;
    const onMessage = (message: MessageEvent) => {
      if (message.source !== frame?.contentWindow) return;
      try {
        const info = JSON.parse(message.data).info;
        duration = info?.duration ?? duration;
        if (duration && info?.currentTime >= duration - 1) {
          send({
            event: "command",
            func: "seekTo",
            args: [TRAILER_START_S, true],
          });
        }
      } catch {
        // not a player message
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <iframe
      ref={frameRef}
      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&disablekb=1&enablejsapi=1&start=${TRAILER_START_S}&modestbranding=1&iv_load_policy=3&fs=0`}
      title={title}
      allow={"autoplay; encrypted-media"}
      tabIndex={-1}
      onLoad={() =>
        frameRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: "listening" }),
          "*",
        )
      }
    />
  );
};

export type ConsoleFocusGame = (game: Game, seed?: boolean) => void;

export type ConsoleRowProps = {
  onFocusGame: ConsoleFocusGame;
  autoplay?: boolean;
  hideTitle?: boolean;
};

export interface ConsoleHeroFocus {
  focused?: Game;
  trailerGameId?: number;
  onFocusGame: ConsoleFocusGame;
}

/**
 * Game focused by the console hero. Every row on the page reports its focused
 * tile here, so the hero art follows whichever row the user is browsing.
 */
export function useConsoleHeroFocus({
  trailer = true,
}: {
  /** Whether the focused game's trailer replaces its art (off on the default home). */
  trailer?: boolean;
} = {}): ConsoleHeroFocus {
  const [focused, setFocused] = useState<Game>();
  const [trailerGameId, setTrailerGameId] = useState<number>();
  // last game the hero focused, so a theme switch (A -> B -> A) restarts the
  // trailer wait while focusing the same tile again keeps it playing
  const focusedIdRef = useRef<number | undefined>(undefined);

  // A -> B -> A must wait for the trailer again: the first game's trailer is
  // dropped as soon as another game takes the hero. Focusing the same tile
  // again (or a row finishing its seed) keeps the current wait/playback.
  const onFocusGame = useCallback((game: Game, seed?: boolean) => {
    if (seed && focusedIdRef.current != null) return;
    if (focusedIdRef.current !== game.id) {
      focusedIdRef.current = game.id;
      setTrailerGameId(undefined);
    }
    setFocused(game);
  }, []);

  const reduceMotion = useReducedMotion();
  // own request: a server without the `videos` relation fails only this one, not the rows
  const videoQuery = useGame(
    focused?.id,
    { relations: { videos: true } },
    undefined,
    { enabled: trailer },
  );
  const videoId = videoQuery.data?.videos?.at(0)?.videoId;

  useEffect(() => {
    if (!trailer || !focused || !videoId || reduceMotion) return;
    const timeout = setTimeout(
      () => setTrailerGameId(focused.id),
      TRAILER_DELAY_MS,
    );
    return () => clearTimeout(timeout);
  }, [trailer, focused, videoId, reduceMotion]);

  return { focused, trailerGameId, onFocusGame };
}

/** Trending games as a console row (the hero row for guests, a shelf otherwise). */
export const ConsoleTrendingRow = (props: ConsoleRowProps) => {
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
      {...props}
    />
  );
};

const RecentlyPlayedRow = ({
  userId,
  fallback,
  ...others
}: ConsoleRowProps & { userId: string; fallback: React.ReactNode }) => {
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

interface ConsoleHeroProps {
  focus: ConsoleHeroFocus;
  /** Rendered under the hero row, so searching starts in the first viewport. */
  search?: React.ReactNode;
  /** Play the focused game's trailer over its art (default). */
  trailer?: boolean;
  /** Hide the hero row's heading ("Trending games", "Recently played"). */
  hideRowTitle?: boolean;
  /**
   * Replaces the hero row (recently played/trending) with these games, e.g.
   * the first search results. `undefined` ids render the loading row.
   */
  rowOverride?: { title: string; gameIds: number[] | undefined };
}

/**
 * Console hero: the focused game's art (and, once the focus settles, its
 * trailer) fills the top of the page behind the game's title and a row of
 * tiles. Signed-in users get their recently played games (trending when they
 * have none); guests get the trending games.
 */
const ConsoleHero = ({
  focus,
  search,
  trailer = true,
  hideRowTitle,
  rowOverride,
}: ConsoleHeroProps) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const reduceMotion = useReducedMotion();
  const { focused, trailerGameId, onFocusGame } = focus;
  // same breakpoint as the hero's mobile height: there the games sit at the bottom of the art
  const isCompact = useMediaQuery("(max-width: 61.99em)", false);
  // same cached request as useConsoleHeroFocus
  const videoQuery = useGame(
    focused?.id,
    { relations: { videos: true } },
    undefined,
    { enabled: trailer },
  );
  const videoId = videoQuery.data?.videos?.at(0)?.videoId;

  // an override row (search results) always takes the hero: its first game is
  // focused as soon as it loads, unlike the default rows that only seed it
  const focusOverrideGame = useCallback(
    (game: Game) => onFocusGame(game),
    [onFocusGame],
  );
  const overrideKey = rowOverride?.gameIds?.join(",");
  // The default row stays mounted (hidden) under an override, so clearing a
  // search shows it again as it was: no reload, skeleton or entrance replay.
  // While hidden it only remembers its focused game (its autoplay must not
  // take the hero from the results); that game gets the hero back after.
  const overriding = rowOverride != undefined;
  const overridingRef = useRef(overriding);
  const lastDefaultGameRef = useRef<Game | undefined>(undefined);
  const focusDefaultGame = useCallback<ConsoleFocusGame>(
    (game, seed) => {
      lastDefaultGameRef.current = game;
      if (!overridingRef.current) onFocusGame(game, seed);
    },
    [onFocusGame],
  );
  useEffect(() => {
    const wasOverriding = overridingRef.current;
    overridingRef.current = overriding;
    if (wasOverriding && !overriding && lastDefaultGameRef.current) {
      onFocusGame(lastDefaultGameRef.current);
    }
  }, [overriding, onFocusGame]);

  const trendingRow = (
    <ConsoleTrendingRow
      onFocusGame={focusDefaultGame}
      autoplay={isCompact}
      hideTitle={hideRowTitle}
    />
  );

  const backdrop =
    focused &&
    (getGameArtUrl(focused, ImageSize.FULL_HD) ??
      getSizedImageUrl(getCoverUrl(focused), ImageSize.FULL_HD));

  return (
    <section className={classes.hero} data-console-hero>
      <div className={classes.media} aria-hidden>
        {backdrop && (
          <div
            // remount per game so the new art fades in
            key={backdrop}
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
        {trailer &&
          videoId &&
          !reduceMotion &&
          trailerGameId === focused?.id && (
            <div className={classes.trailer} data-console-trailer>
              <TrailerFrame videoId={videoId} title={focused?.name} />
            </div>
          )}
      </div>
      {/* fixed-height slot on the home, so a two-line name doesn't push the page */}
      <div className={classes.titleSlot}>
        <Title order={2} className={classes.focusedTitle}>
          {focused?.name ?? <>&nbsp;</>}
        </Title>
      </div>
      {/* the results row fades in on each search; the default row is only
          hidden meanwhile, so it comes back instantly */}
      {rowOverride && (
        <div className={classes.rowSwap}>
          <ConsoleGameRow
            key={overrideKey ?? "loading"}
            title={rowOverride.title}
            gameIds={rowOverride.gameIds}
            onFocusGame={focusOverrideGame}
            autoplay={isCompact}
            hideTitle={hideRowTitle}
          />
        </div>
      )}
      <div className={"w-full"} hidden={overriding}>
        {userId ? (
          <RecentlyPlayedRow
            userId={userId}
            onFocusGame={focusDefaultGame}
            fallback={trendingRow}
            autoplay={isCompact}
            hideTitle={hideRowTitle}
          />
        ) : (
          trendingRow
        )}
      </div>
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

export { ConsoleHero };
