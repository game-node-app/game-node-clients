import { Game, GameRelatedGamesResponseDto } from "@repo/wrapper/server";

export type GameRelatedRelation = keyof GameRelatedGamesResponseDto;

/**
 * Flattens the requested relations of a `/related` response into one list,
 * keeping the first occurrence of each game (a remaster that is also listed as
 * an expanded game appears once).
 */
export function getRelatedGamesForRelations(
  related: GameRelatedGamesResponseDto | undefined,
  relations: GameRelatedRelation | readonly GameRelatedRelation[],
): Game[] {
  if (!related) return [];

  const properties: readonly GameRelatedRelation[] =
    typeof relations === "string" ? [relations] : relations;
  const games = properties
    .map((property) => {
      const value = related[property];
      return Array.isArray(value) ? value : [];
    })
    .flat()
    .filter((game): game is Game => game != undefined);

  return Array.from(new Map(games.map((game) => [game.id, game])).values());
}
