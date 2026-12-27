import { useQueries } from "@tanstack/react-query";
import { SearchService } from "@repo/wrapper/search";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";

/**
 * Cover art for the words, looked up by title: unlimited boards are drawn on the
 * device and only know names. Words without a name (still hidden) get none.
 */
export function useWordSearchCovers(names: string[]) {
  return useQueries({
    queries: names.map((name) => ({
      queryKey: ["game", "word-search-cover", name],
      enabled: !!name,
      staleTime: Infinity,
      queryFn: async () => {
        const response = await SearchService.postSearchGames({
          query: name,
          limit: 20,
        });
        const title = name.toLowerCase();
        const covered =
          response.data?.items?.filter((item) => item.coverUrl) ?? [];
        // Some titles are only listed with a series or subtitle around them
        // ("Halo: Combat Evolved"): the whole word still has to be there.
        const game =
          covered.find((item) => item.name?.toLowerCase() === title) ??
          covered.find((item) =>
            item.name
              ?.toLowerCase()
              .split(/[^a-z0-9]+/)
              .includes(title),
          );
        return (
          getSafeSizedImageUrl(game?.coverUrl, ImageSize.COVER_BIG) ?? null
        );
      },
    })),
  }).map((query) => query.data);
}
