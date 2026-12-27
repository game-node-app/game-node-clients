import { useState } from "react";
import { Button, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import { useCollectionEntriesForUserId } from "#@/components/collection/collection-entry/hooks/useCollectionEntriesForUserId";
import { useFavoriteCollectionEntriesForUserId } from "#@/components/collection/collection-entry/hooks/useFavoriteCollectionEntriesForUserId";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { ConsoleGameRow } from "./ConsoleGameRow";
import type { ConsoleRowProps } from "./ConsoleHero";
import rowClasses from "./ConsoleGameRow.module.css";
import classes from "./ConsoleHome.module.css";

// few enough that the covers keep their size instead of shrinking to fit
const SHELF_LIMIT = 8;

// IGDB genre ids, one chip each
const GENRES = [
  { id: 12, label: "console.home.genres.rpg" },
  { id: 31, label: "console.home.genres.adventure" },
  { id: 5, label: "console.home.genres.shooter" },
  { id: 32, label: "console.home.genres.indie" },
  { id: 15, label: "console.home.genres.strategy" },
  { id: 8, label: "console.home.genres.platform" },
] as const;

// IGDB platform ids: Xbox Series X|S and Xbox One
const XBOX_PLATFORM_IDS = [169, 49];

const toGameIds = (entries: { gameId: number }[] | undefined) =>
  entries && [...new Set(entries.map((entry) => entry.gameId))];

const PlayingRow = ({
  userId,
  ...props
}: ConsoleRowProps & { userId: string }) => {
  const { t } = useTranslation();
  const query = useCollectionEntriesForUserId({
    userId,
    status: "playing" as Parameters<
      typeof useCollectionEntriesForUserId
    >[0]["status"],
    limit: SHELF_LIMIT,
  });

  return (
    <ConsoleGameRow
      title={t("console.home.playing")}
      gameIds={query.isError ? [] : toGameIds(query.data?.data)}
      {...props}
    />
  );
};

const FavoritesRow = ({
  userId,
  ...props
}: ConsoleRowProps & { userId: string }) => {
  const { t } = useTranslation();
  const query = useFavoriteCollectionEntriesForUserId(userId, 0, SHELF_LIMIT);

  return (
    <ConsoleGameRow
      title={t("console.home.favorites")}
      gameIds={query.isError ? [] : toGameIds(query.data?.data)}
      {...props}
    />
  );
};

const toIds = (items: { sourceId?: unknown }[] | undefined) =>
  items
    ?.map((item) => item.sourceId)
    .filter((id): id is number => typeof id === "number");

/** Trending games of a slice, without the ones the hero's trending row already shows. */
const useTrendingIds = (criteria: {
  platforms?: number[];
  genres?: number[];
}) => {
  // same request as `ConsoleTrendingRow`, so react-query shares it
  const overall = useTrendingGames({
    ...DEFAULT_SEARCH_TRENDING_GAMES_DTO,
    limit: 10,
  });
  const query = useTrendingGames({
    period: StatisticsRankingsRequestDto.period.MONTH,
    criteria,
    offset: 0,
    limit: SHELF_LIMIT * 3,
  });

  if (query.isError) return [];
  const ids = toIds(query.data?.items);
  if (!ids) return undefined;

  const shown = new Set(toIds(overall.data?.items));
  const fresh = ids.filter((id) => !shown.has(id));
  // a narrow slice may be nothing but hero games: repeating beats an empty row
  return (fresh.length >= SHELF_LIMIT / 2 ? fresh : ids).slice(0, SHELF_LIMIT);
};

const XboxTrendingRow = (props: ConsoleRowProps) => {
  const { t } = useTranslation();
  const gameIds = useTrendingIds({ platforms: XBOX_PLATFORM_IDS });

  return (
    <ConsoleGameRow
      title={t("console.home.onXbox")}
      gameIds={gameIds}
      {...props}
    />
  );
};

/** One row for every genre: the chips switch it, instead of a row per genre. */
const GenreShelf = (props: ConsoleRowProps) => {
  const { t } = useTranslation();
  const [genre, setGenre] = useState<(typeof GENRES)[number]>(GENRES[0]);
  const gameIds = useTrendingIds({ genres: [genre.id] });
  const title = t("console.home.byGenre");

  return (
    <Stack className={classes.shelf} data-console-shelf>
      <div className={classes.shelfHeader}>
        <Text component="h2" className={rowClasses.rowTitle}>
          {title}
        </Text>
        <div className={classes.chips} role="group" aria-label={title}>
          {GENRES.map((item) => (
            <Button
              key={item.id}
              size="compact-md"
              radius="xl"
              variant={item.id === genre.id ? "filled" : "default"}
              aria-pressed={item.id === genre.id}
              onClick={() => setGenre(item)}
            >
              {t(item.label)}
            </Button>
          ))}
        </div>
      </div>
      <ConsoleGameRow
        key={genre.id}
        title={t(genre.label)}
        gameIds={gameIds}
        hideTitle
        {...props}
      />
    </Stack>
  );
};

export { FavoritesRow, GenreShelf, PlayingRow, XboxTrendingRow };
