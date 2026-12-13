import { useMemo } from "react";
import { useInfiniteSearchGames } from "#@/components/game/hooks/useInfiniteSearchGames";
import { useGames } from "#@/components/game/hooks/useGames";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import type { OnboardingGameInput } from "../types";
import {
  gameToPickInput,
  getGenreChips,
  searchGameToPickInput,
  type GenreChip,
} from "./util";

/** Games of the default shelf; also the source of the genre chips. */
export const GAMES_TRENDING_LIMIT = 24;

export const GAMES_SEARCH_PAGE_SIZE = 24;

/** Below this the search endpoint would answer noise for one keystroke. */
export const GAMES_MIN_SEARCH_LENGTH = 2;

export interface UseGamesCatalogueResult {
  items: OnboardingGameInput[];
  /** Genres of the offered shelf, most frequent first. */
  genreChips: GenreChip[];
  isSearching: boolean;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  totalResults: number | null;
}

function dedupeById(items: OnboardingGameInput[]): OnboardingGameInput[] {
  const seen = new Set<number>();

  return items.filter((item) => {
    if (seen.has(item.id)) return false;

    seen.add(item.id);

    return true;
  });
}

/**
 * The games the picker offers: the trending shelf by default, the catalogue
 * search as soon as the query is long enough, refined by the genre chip.
 *
 * Both sources are real catalogue data. The genre chips are drawn from the
 * trending shelf, so a chip always has at least one game behind it with no
 * search typed.
 */
export function useGamesCatalogue(
  debouncedQuery: string,
  genre: string | null,
): UseGamesCatalogueResult {
  const query = debouncedQuery.trim();
  const isSearching = query.length >= GAMES_MIN_SEARCH_LENGTH;

  const trendingQuery = useTrendingGames({
    limit: GAMES_TRENDING_LIMIT,
    offset: 0,
  });
  const trendingGameIds = useMemo(
    () =>
      (trendingQuery.data?.items ?? []).flatMap(({ sourceId }) =>
        typeof sourceId === "number" ? [sourceId] : [],
      ),
    [trendingQuery.data],
  );
  const trendingGamesQuery = useGames(
    {
      gameIds: trendingGameIds,
      relations: { cover: true, artworks: true, genres: true },
    },
    false,
    "off",
  );
  const trendingItems = useMemo(
    () => (trendingGamesQuery.data ?? []).map(gameToPickInput),
    [trendingGamesQuery.data],
  );

  const searchQuery = useInfiniteSearchGames(
    {
      query,
      genres: genre ? [genre] : undefined,
      limit: GAMES_SEARCH_PAGE_SIZE,
    },
    isSearching,
  );
  const searchItems = useMemo(() => {
    const pages = searchQuery.data?.pages ?? [];

    return dedupeById(
      pages.flatMap((page) =>
        (page.data?.items ?? []).flatMap((game) =>
          typeof game.id === "number" ? [searchGameToPickInput(game)] : [],
        ),
      ),
    );
  }, [searchQuery.data]);

  const items = useMemo(() => {
    if (isSearching) return searchItems;

    return genre
      ? trendingItems.filter((item) => (item.genres ?? []).includes(genre))
      : trendingItems;
  }, [genre, isSearching, searchItems, trendingItems]);

  const genreChips = useMemo(
    () => getGenreChips(trendingItems.map((item) => item.genres ?? [])),
    [trendingItems],
  );

  const isLoading = isSearching
    ? searchQuery.isLoading
    : trendingQuery.isLoading || trendingGamesQuery.isLoading;
  const isError = isSearching
    ? searchQuery.isError
    : trendingQuery.isError || trendingGamesQuery.isError;

  const totalResults = isSearching
    ? (searchQuery.data?.pages.at(-1)?.pagination?.totalItems ?? null)
    : null;

  const refetch = () => {
    if (isSearching) {
      void searchQuery.refetch();

      return;
    }

    void trendingQuery.refetch();
    void trendingGamesQuery.refetch();
  };

  return {
    items,
    genreChips,
    isSearching,
    isLoading,
    isError,
    refetch,
    hasNextPage: isSearching && Boolean(searchQuery.hasNextPage),
    isFetchingNextPage: searchQuery.isFetchingNextPage,
    fetchNextPage: () => {
      void searchQuery.fetchNextPage();
    },
    totalResults,
  };
}
