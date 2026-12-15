import type { Game, GameRepositoryFindOneDto } from "@repo/wrapper/server";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";

/**
 * Relations the focus panel needs: artwork/screenshots for the panel image,
 * cover as a fallback, credits and genres for the details line, platforms for
 * the shelf action when the viewer has no preferred platform yet.
 */
export const REVIEW_FEED_FOCUS_GAME_DTO: GameRepositoryFindOneDto = {
  relations: {
    cover: true,
    artworks: true,
    screenshots: true,
    genres: true,
    platforms: true,
    involvedCompanies: {
      company: true,
    },
  },
};

export function getReviewFocusGameArt(
  game: Pick<Game, "artworks" | "screenshots" | "cover"> | null | undefined,
) {
  if (!game) return undefined;
  return getGameArtUrl(game, ImageSize.FULL_HD) ?? undefined;
}
