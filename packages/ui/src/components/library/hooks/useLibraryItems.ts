import { useMemo } from "react";
import { CollectionEntryListItemDto, Game } from "@repo/wrapper/server";
import {
  GamesByPagesResult,
  useGamesByPages,
} from "#@/components/game/hooks/useGamesByPages";
import { LIBRARY_ENTRIES_DEFAULT_LIMIT } from "#@/components/library/api/libraryApi";

/** A listed entry paired with its game (cover, genres, companies). */
export interface LibraryItem {
  entry: CollectionEntryListItemDto;
  /** Undefined while the game read is loading. */
  game: Game | undefined;
}

export interface UseLibraryItemsResult {
  items: LibraryItem[];
  /** Unique game ids in entry order. */
  gameIds: number[];
  gamesQuery: GamesByPagesResult;
}

const GAME_RELATIONS = {
  cover: true,
  genres: true,
  involvedCompanies: { company: true },
};

/**
 * Games are read separately from the entry listing (the list carries a
 * trimmed game), one request per page of entries. Duplicated game ids within
 * a page are collapsed.
 *
 * A single read of every loaded id changed its key with each page loaded, so
 * scrolling re-requested all previous games (30, 60, 90...) and left a copy of
 * each list in the persisted cache. Page-sized chunks keep earlier keys stable.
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

  const pages = useMemo(() => {
    const list = entries ?? [];
    const chunks: number[][] = [];
    for (let i = 0; i < list.length; i += LIBRARY_ENTRIES_DEFAULT_LIMIT) {
      const slice = list.slice(i, i + LIBRARY_ENTRIES_DEFAULT_LIMIT);
      chunks.push([...new Set(slice.map((entry) => entry.gameId))]);
    }
    return chunks;
  }, [entries]);

  const gamesQuery = useGamesByPages(pages, GAME_RELATIONS, {
    ownerUserId: ownerId,
  });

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
