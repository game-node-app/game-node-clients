import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useTranslation } from "@repo/locales";
import type { Game } from "@repo/wrapper/server";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useGames } from "#@/components/game/hooks/useGames";
import { CONSOLE_GAME_RELATIONS } from "#@/theme/experiences/console/ConsoleGameRow";
import { handleConsoleRowKeyDown } from "#@/theme/experiences/console/consoleRowNavigation";
import { Link, useRouter } from "#@/util";
import { V5_WIDE_LIMITS, useV5WideTier } from "../shared";
import classes from "./HomeV5Hero.module.css";

/** Same pace as the console hero: enough time to see each focused backdrop. */
const AUTOPLAY_MS = 8000;
/** Wait for the active tile to grow before scrolling it to the first position. */
const TILE_RESIZE_MS = 220;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export interface HomeV5HeroRowProps {
  /** Cover ids: recently played in API order, trending as fallback. */
  gameIds: number[];
  focusedId?: number;
  onFocusGame: (game: Game) => void;
  layout: "web" | "mobile";
  isLoading?: boolean;
  /** Stops the mobile autoplay (a dialog of the focused game is open). */
  paused?: boolean;
}

/**
 * Console cover row of the hero. Web fits the tier's cover count across the
 * width (the focused one grows with a light border and shadow); mobile is a
 * large, scroll-snapped strip with an autoplay selection (like the console
 * home) and a small dots indicator.
 *
 * Hovering or focusing a cover changes the hero's focus game, and clicking it
 * opens the game page (on web the cover is a real link). Without a hover, the
 * first tap on another cover only selects it and the next one opens it.
 */
export function HomeV5HeroRow({
  gameIds,
  focusedId,
  onFocusGame,
  layout,
  isLoading,
  paused = false,
}: HomeV5HeroRowProps) {
  const { t } = useTranslation();
  const isMobile = layout === "mobile";
  const wideTier = useV5WideTier();
  const skeletonCount = isMobile ? 4 : V5_WIDE_LIMITS[wideTier].heroCovers;
  const rowRef = useRef<HTMLDivElement>(null);
  // Restarts the autoplay countdown whenever the person touches the strip.
  const [interaction, setInteraction] = useState(0);
  const router = useRouter();
  // Decided on press: the tap itself focuses the cover before the click fires.
  const selectOnlyRef = useRef(false);

  const gamesQuery = useGames({ gameIds, relations: CONSOLE_GAME_RELATIONS });
  const idsKey = gameIds.join(",");
  const games = useMemo(
    () =>
      gameIds
        .map((id) => gamesQuery.data?.find((game) => game.id === id))
        .filter((game): game is Game => game != undefined),
    // oxlint-disable-next-line react/exhaustive-deps -- key keeps API order
    [idsKey, gamesQuery.data],
  );

  const activeId = focusedId ?? games[0]?.id;
  const activeIndex = games.findIndex((game) => game.id === activeId);

  useEffect(() => {
    if (!isMobile || paused || games.length < 2 || prefersReducedMotion()) {
      return;
    }
    const nextGame = games[(Math.max(activeIndex, 0) + 1) % games.length];
    const timeout = setTimeout(() => onFocusGame(nextGame), AUTOPLAY_MS);
    return () => clearTimeout(timeout);
  }, [activeIndex, games, interaction, isMobile, onFocusGame, paused]);

  // The console row keeps the selected tile at the first position on mobile.
  useEffect(() => {
    const row = rowRef.current;
    if (!isMobile || !row || activeId == null) return;
    const timeout = setTimeout(() => {
      if (!row.isConnected) return;
      const tile = row.querySelector<HTMLElement>("[data-active]");
      if (!tile) return;
      const padding = Number.parseFloat(getComputedStyle(row).paddingLeft) || 0;
      row.scrollTo?.({
        left:
          row.scrollLeft +
          tile.getBoundingClientRect().left -
          row.getBoundingClientRect().left -
          (Number.isFinite(padding) ? padding : 0),
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }, TILE_RESIZE_MS);
    return () => clearTimeout(timeout);
  }, [activeId, isMobile]);

  if (isLoading && games.length === 0) {
    return (
      <div className={classes.rowBlock}>
        <div className={classes.row} aria-hidden>
          {Array.from({ length: skeletonCount }, (_, index) => (
            <div key={index} className={classes.tileSkeleton} />
          ))}
        </div>
      </div>
    );
  }

  if (games.length === 0) return null;

  const handlePress = (event: PointerEvent, isActive: boolean) => {
    selectOnlyRef.current = !isActive && event.pointerType !== "mouse";
  };

  /** Whether this click should open the game page rather than just select. */
  const shouldOpen = (event: MouseEvent, game: Game) => {
    // `detail` is 0 for keyboard clicks, and focus has already selected.
    const selectOnly = event.detail !== 0 && selectOnlyRef.current;
    selectOnlyRef.current = false;
    if (selectOnly) onFocusGame(game);
    return !selectOnly;
  };

  return (
    <div className={classes.rowBlock}>
      <div className={classes.rowWrap}>
        <div
          ref={rowRef}
          data-console-row
          className={classes.row}
          onKeyDown={handleConsoleRowKeyDown}
          onPointerDown={
            isMobile ? () => setInteraction((count) => count + 1) : undefined
          }
          data-slot="home-v5-cover-row"
        >
          {games.map((game, index) => {
            const coverUrl = getCoverUrl(game);
            const cover1x = getSizedImageUrl(coverUrl, ImageSize.COVER_BIG);
            const cover2x = getSizedImageUrl(coverUrl, ImageSize.COVER_BIG_2X);
            const isActive = game.id === activeId;

            const tileProps = {
              "data-console-tile": true,
              "data-active": isActive || undefined,
              "aria-label": game.name,
              className: classes.tile,
              onFocus: () => onFocusGame(game),
              onMouseEnter: () => onFocusGame(game),
              onPointerDown: (event: PointerEvent) =>
                handlePress(event, isActive),
            };
            const cover = (
              <img
                src={cover1x ?? "/img/game_placeholder.jpeg"}
                srcSet={
                  cover1x && cover2x
                    ? `${cover1x} 264w, ${cover2x} 528w`
                    : undefined
                }
                sizes="(max-width: 48em) 150px, 264px"
                alt=""
                loading={index < 3 ? "eager" : "lazy"}
                decoding="async"
              />
            );

            return isMobile ? (
              <button
                key={game.id}
                type="button"
                {...tileProps}
                aria-pressed={isActive}
                onClick={(event) => {
                  if (shouldOpen(event, game)) {
                    void router.push(`/game/${game.id}`);
                  }
                }}
              >
                {cover}
              </button>
            ) : (
              <Link
                key={game.id}
                href={`/game/${game.id}`}
                {...tileProps}
                aria-current={isActive || undefined}
                onClick={(event) => {
                  if (!shouldOpen(event, game)) event.preventDefault();
                }}
              >
                {cover}
              </Link>
            );
          })}
        </div>
      </div>
      {isMobile && games.length > 1 && (
        <div
          className={classes.dots}
          role="tablist"
          aria-label={t("home.v5.hero.a11y.covers")}
        >
          {games.map((game) => {
            const isActive = game.id === activeId;
            return (
              <button
                key={game.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={game.name}
                data-active={isActive || undefined}
                className={classes.dot}
                onClick={() => onFocusGame(game)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
