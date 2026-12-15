import { GAME_COVER_PLACEHOLDER } from "#@/components/game/hooks/useGameCoverImage";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import type { Game } from "@repo/wrapper/server";

export function getFeedCoverSrc(
  cover: { url?: string | null } | null | undefined,
  size: ImageSize = ImageSize.COVER_BIG_2X,
) {
  const raw = cover?.url ?? undefined;
  if (!raw) return GAME_COVER_PLACEHOLDER;
  return getSafeSizedImageUrl(raw, size) ?? raw;
}

export function getFeedFullGameCoverSrc(
  game: Pick<Game, "cover"> | null | undefined,
  size: ImageSize = ImageSize.COVER_BIG_2X,
) {
  return getFeedCoverSrc(game?.cover, size);
}
