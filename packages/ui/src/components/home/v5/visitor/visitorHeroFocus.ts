import type { Game } from "@repo/wrapper/server";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useGames } from "#@/components/game/hooks/useGames";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import {
  type ConsoleFocusGame,
  useConsoleHeroFocus,
} from "#@/theme/experiences/console/ConsoleHero";
import { CONSOLE_GAME_RELATIONS } from "#@/theme/experiences/console/ConsoleGameRow";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";

const TRENDING_LIMIT = 10;
/** Covers drawn in the hero's "Em alta agora" strip (5 on mobile to match the frame). */
export const VISITOR_TRENDING_COVERS = { web: 6, mobile: 5 } as const;

export interface VisitorHeroBackdrop {
  src: string;
  srcSet?: string;
}

export interface VisitorHeroFocus {
  /** Trending games, in ranking order. */
  games: Game[];
  /** The game whose art fills the hero: the last focused one, or the first trending. */
  active?: Game;
  backdrop?: VisitorHeroBackdrop;
  /** Fade the art in: only when a tile other than the default one is focused. */
  animate: boolean;
  onFocusGame: ConsoleFocusGame;
}

/**
 * The console hero's focus machinery (art swap on focusing a cover, no trailer)
 * wired to the trending ranking, so the visitor hero shows the focused game's
 * art, name and covers with the same data as the signed-in hero.
 */
export function useVisitorHeroFocus(): VisitorHeroFocus {
  const { focused, onFocusGame } = useConsoleHeroFocus({ trailer: false });
  const trendingQuery = useTrendingGames({
    ...DEFAULT_SEARCH_TRENDING_GAMES_DTO,
    limit: TRENDING_LIMIT,
  });
  const trendingIds = (trendingQuery.data?.items ?? []).flatMap((item) =>
    typeof item.sourceId === "number" ? [item.sourceId] : [],
  );
  const gamesQuery = useGames({
    gameIds: trendingIds,
    relations: CONSOLE_GAME_RELATIONS,
  });
  // Keeps the ranking order, which the games endpoint does not know about.
  const games = trendingIds
    .map((id) => gamesQuery.data?.find((game) => game.id === id))
    .filter((game): game is Game => game != undefined);
  const defaultGame = games[0];
  const active = focused ?? defaultGame;

  const full = active
    ? (getGameArtUrl(active, ImageSize.FULL_HD) ??
      getSafeSizedImageUrl(getCoverUrl(active), ImageSize.FULL_HD))
    : undefined;
  const med = active
    ? (getGameArtUrl(active, ImageSize.SCREENSHOT_MED) ??
      getSafeSizedImageUrl(getCoverUrl(active), ImageSize.SCREENSHOT_MED))
    : undefined;
  const big = active
    ? (getGameArtUrl(active, ImageSize.SCREENSHOT_BIG) ??
      getSafeSizedImageUrl(getCoverUrl(active), ImageSize.SCREENSHOT_BIG))
    : undefined;
  const backdrop =
    full != undefined
      ? {
          src: full,
          srcSet:
            med && big ? `${med} 569w, ${big} 889w, ${full} 1920w` : undefined,
        }
      : undefined;

  return {
    games,
    active,
    backdrop,
    animate: focused != undefined && focused.id !== defaultGame?.id,
    onFocusGame,
  };
}

/** Cover art of a trending game, sized for the small hero covers. */
export function getVisitorCover(game: Game) {
  const coverUrl = getCoverUrl(game);
  const cover1x = getSafeSizedImageUrl(coverUrl, ImageSize.COVER_BIG);
  const cover2x = getSafeSizedImageUrl(coverUrl, ImageSize.COVER_BIG_2X);
  return {
    src: cover1x ?? "/img/game_placeholder.jpeg",
    srcSet: cover1x && cover2x ? `${cover1x} 264w, ${cover2x} 528w` : undefined,
  };
}
