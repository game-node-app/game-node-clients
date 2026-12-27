import { useGame } from "#@/components/game/hooks/useGame";
import { getRecapBackdropImages } from "#@/components/wrapped/card/recapBackdropImages";

/** Official art of the game a prompt names; nothing for prompts about no franchise. */
export const useCardBackdrop = (gameId: number | undefined) => {
  const { data } = useGame(gameId, {
    relations: { artworks: true, screenshots: true },
  });
  // The first one, so the card looks the same all day and for everyone.
  return gameId ? getRecapBackdropImages(data ?? undefined)[0]?.url : undefined;
};
