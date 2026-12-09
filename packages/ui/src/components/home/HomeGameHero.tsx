import type { ReactNode } from "react";
import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { FindAllPlaytimeFiltersDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { usePlaytimeForUser } from "#@/components/playtime/hooks/usePlaytimeForUser";
// Direct file import (the console folder is not a barrel): the default home
// reuses the console hero so every theme gets the same full-bleed banner.
import {
  ConsoleHero,
  type ConsoleFocusGame,
  ConsoleTrendingRow,
  useConsoleHeroFocus,
} from "#@/theme/experiences/console/ConsoleHero";

/**
 * Trending row after the hero, only when the hero row shows recently played
 * games. Without synced playtime the hero row already falls back to trending,
 * so a second one would repeat it. Same request as the hero's recently played
 * row (shared cache).
 */
const ExtraTrendingRow = ({
  userId,
  onFocusGame,
}: {
  userId: string;
  onFocusGame: ConsoleFocusGame;
}) => {
  const playtimeQuery = usePlaytimeForUser({
    userId,
    period: FindAllPlaytimeFiltersDto.period.ALL,
    orderBy: { lastPlayedDate: "DESC" },
    limit: 10,
  });
  const hasRecentlyPlayed = (playtimeQuery.data?.data.length ?? 0) > 0;

  if (!hasRecentlyPlayed) return null;

  return <ConsoleTrendingRow onFocusGame={onFocusGame} />;
};

interface HomeGameHeroProps {
  /** Search UI rendered under the hero row. */
  search?: ReactNode;
  /**
   * While searching, the first results take the hero row (and its art) and
   * the page lists the rest. `searchGameIds` is undefined while it loads.
   */
  searching?: boolean;
  searchGameIds?: number[];
}

/**
 * Home banner of the default experience, identical to the console (Xbox) hero:
 * the focused game's art (no trailer) fills the top of the page behind its title
 * and a row of tiles. Signed-in users with recently played games also get the
 * trending row right after.
 */
const HomeGameHero = ({
  search,
  searching,
  searchGameIds,
}: HomeGameHeroProps) => {
  const { t } = useTranslation();
  const userId = useUserId();
  // Art only: the default home never plays the YouTube trailer.
  const focus = useConsoleHeroFocus({ trailer: false });

  return (
    <Stack className={"w-full"} data-home-game-hero>
      <ConsoleHero
        focus={focus}
        search={search}
        trailer={false}
        hideRowTitle
        rowOverride={
          searching
            ? { title: t("home.searchResults"), gameIds: searchGameIds }
            : undefined
        }
      />
      {userId && !searching && (
        <ExtraTrendingRow userId={userId} onFocusGame={focus.onFocusGame} />
      )}
    </Stack>
  );
};

export { HomeGameHero };
