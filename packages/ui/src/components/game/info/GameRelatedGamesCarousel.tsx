import { useRelatedGames } from "#@/components/game/hooks/useRelatedGames";
import { GameInfoCarousel } from "#@/components/game/info/carousel/GameInfoCarousel";
import { DetailsBox } from "#@/components/general/DetailsBox";
import { Box } from "@mantine/core";
import { Game, GameRelatedGamesResponseDto } from "@repo/wrapper/server";
import { useMemo } from "react";

export type GameRelatedGamesRelation = keyof GameRelatedGamesResponseDto;

interface GameRelatedGameCarouselProps {
  title: string;
  gameId: number;
  relationProperty: GameRelatedGamesRelation | GameRelatedGamesRelation[];
}

const GameRelatedGamesCarousel = ({
  title,
  gameId,
  relationProperty,
}: GameRelatedGameCarouselProps) => {
  const relatedGamesQuery = useRelatedGames(gameId);

  const targetGames = useMemo(() => {
    const targetProperties = Array.isArray(relationProperty)
      ? relationProperty
      : [relationProperty];

    const games = targetProperties
      .map((property) => relatedGamesQuery.data?.[property])
      .flat(1)
      .filter((game): game is Game => game != undefined);

    return Array.from(new Map(games.map((game) => [game.id, game])).values());
  }, [relatedGamesQuery.data, relationProperty]);

  const isEmpty = targetGames.length === 0;

  if (isEmpty) return null;

  return (
    <DetailsBox title={title} withPadding withDimmedTitle withBackground>
      <Box className={"lg:p-3"}>
        <GameInfoCarousel
          isLoading={relatedGamesQuery.isLoading}
          isError={relatedGamesQuery.isError}
          games={targetGames || []}
        />
      </Box>
    </DetailsBox>
  );
};

export { GameRelatedGamesCarousel };