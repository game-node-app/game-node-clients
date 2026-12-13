import { useMemo } from "react";
import { useGames } from "#@/components/game/hooks/useGames";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import type { OnboardingCover } from "../types";
import { repeatCovers } from "./welcomeCovers";

/** How many popular games the mural and the avatar presets read. */
export const ONBOARDING_MURAL_TRENDING_LIMIT = 24;

export interface WelcomeCoversResult {
  /** Real popular games with a sized cover, in the order they arrived. */
  covers: OnboardingCover[];
  /** `covers`, repeated when there are not enough for the mural. */
  muralCovers: OnboardingCover[];
  /** The first read is still in flight; the wall may show its placeholders. */
  isPending: boolean;
}

/**
 * Covers of the living mural: the public popular-games ranking, with their
 * repository covers. It works signed out (the ranking and the repository read
 * are public) and never invents a game. The fully rendered URL asks the image
 * host for a wall-sized cover instead of the tiny thumbnail the API returns.
 */
export function useWelcomeCovers(): WelcomeCoversResult {
  const trending = useTrendingGames({
    limit: ONBOARDING_MURAL_TRENDING_LIMIT,
    offset: 0,
  });

  const gameIds = useMemo(
    () =>
      (trending.data?.items ?? []).flatMap(({ sourceId }) =>
        typeof sourceId === "number" ? [sourceId] : [],
      ),
    [trending.data],
  );

  const games = useGames({ gameIds, relations: { cover: true } }, false, "off");

  const covers = useMemo<OnboardingCover[]>(() => {
    const result: OnboardingCover[] = [];
    const seen = new Set<number>();

    for (const game of games.data ?? []) {
      const gameId = game.id;
      const url = getCoverUrl(game);

      if (typeof gameId !== "number" || !url || seen.has(gameId)) continue;

      seen.add(gameId);
      result.push({
        id: gameId,
        url: getSafeSizedImageUrl(url, ImageSize.COVER_BIG) ?? url,
        name: game.name ?? "",
      });
    }

    return result;
  }, [games.data]);

  return {
    covers,
    muralCovers: useMemo(() => repeatCovers(covers), [covers]),
    isPending: trending.isPending || (gameIds.length > 0 && games.isPending),
  };
}
