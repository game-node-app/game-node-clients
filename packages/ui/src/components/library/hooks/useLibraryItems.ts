import { useMemo } from "react";
import { CollectionEntryListItemDto, Game } from "@repo/wrapper/server";
import { useGames } from "#@/components/game/hooks/useGames";
import type { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";

/** A listed entry paired with its game (cover, genres, companies). */
export interface LibraryItem {
  entry: CollectionEntryListItemDto;
  /** Undefined while the game read is loading. */
  game: Game | undefined;
}

export interface UseLibraryItemsResult {
  items: LibraryItem[];
  /** Unique game ids in entry order (the key of the games read). */
  gameIds: number[];
  gamesQuery: ExtendedUseQueryResult<Game[]>;
}

/**
 * Games are read separately from the entry listing (the list carries a
 * trimmed game). Empty or duplicated game ids are collapsed so one page makes
 * a single game request.
 */
export function useLibraryItems(
  entries: CollectionEntryListItemDto[] | undefined,
  ownerId: string | undefined,
): UseLibraryItemsResult {
  const gameIds = useMemo(() => {
    const seen = new Set<number>();
    const ids: number[] = [];
    for (const entry of entries ?? []) {
      if (seen.has(entry.gameId)) continue;
      seen.add(entry.gameId);
      ids.push(entry.gameId);
    }
    return ids;
  }, [entries]);

  const gamesQuery = useGames(
    {
      gameIds,
      relations: {
        cover: true,
        genres: true,
        involvedCompanies: { company: true },
      },
    },
    true,
    { ownerUserId: ownerId },
  );

  const items = useMemo(() => {
    const gamesById = new Map(
      (gamesQuery.data ?? []).map((game) => [game.id, game]),
    );
    return (entries ?? []).map((entry) => ({
      entry,
      game: gamesById.get(entry.gameId),
    }));
  }, [entries, gamesQuery.data]);

  return { items, gameIds, gamesQuery };
}
