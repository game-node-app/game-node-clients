import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { buildPresenterComponent } from "#@/context";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { HomeViewProps } from "#@/components/home/HomeView";
import { useRecommendations } from "#@/components/recommendation/hook/useRecommendations";
import { ConsoleGameRow } from "./ConsoleGameRow";
import {
  ConsoleHero,
  type ConsoleRowProps,
  ConsoleTrendingRow,
  useConsoleHeroFocus,
  useRecentPlaytime,
} from "./ConsoleHero";
import classes from "./ConsoleHome.module.css";
import {
  FavoritesRow,
  GenreShelf,
  PlayingRow,
  XboxTrendingRow,
} from "./ConsoleShelves";

const RecommendedRow = (props: ConsoleRowProps) => {
  const { t } = useTranslation();
  const recommendationsQuery = useRecommendations("played", 10);

  return (
    <ConsoleGameRow
      title={t("recommendation.basedOnPlayed")}
      gameIds={
        recommendationsQuery.isError ? [] : recommendationsQuery.data?.gameIds
      }
      {...props}
    />
  );
};

/** Without playtime the hero row already is the trending one. */
const TrendingBelowRecent = ({
  userId,
  ...props
}: ConsoleRowProps & { userId: string }) => {
  const recent = useRecentPlaytime(userId);
  if (recent.isError || !recent.data?.data.length) return null;

  return <ConsoleTrendingRow {...props} />;
};

// Resolved through the presenter registry so a theme screen pack can override
// them; the empty fallback keeps the console pack independent from the default
// release/blog implementations (the experience pack always provides these).
const HomeReleasesPresenter = buildPresenterComponent(
  "HomeReleases",
  () => null,
);
const RecentBlogPostsPresenter = buildPresenterComponent(
  "RecentBlogPostsCarousel",
  () => null,
);

/**
 * Console home used by every theme with the `console` experience: the focused
 * game's art fills the hero behind horizontal rows of tiles. The per-theme look
 * comes from tokens and CSS Modules; the screen pack can restyle the same
 * `data-console-*` hooks.
 *
 * `search` sits under the hero row so searching starts in the first viewport.
 * Releases and the blog section come from their presenters (so a theme screen
 * pack can override them); `captures` follows the game rows and
 * `extras` keeps platform-only sections such as events and activities. The
 * rest of `children` is intentionally not rendered: the console composition
 * replaces those sections instead of duplicating them.
 */
const ConsoleHome = ({
  search,
  events,
  extras,
  captures,
  blog,
}: HomeViewProps) => {
  const userId = useUserId();
  const focus = useConsoleHeroFocus({ trailer: false });

  return (
    <Stack className={classes.home} data-console-home>
      <ConsoleHero focus={focus} search={search} trailer={false} />
      {events}
      {userId && (
        <TrendingBelowRecent userId={userId} onFocusGame={focus.onFocusGame} />
      )}
      {userId && <RecommendedRow onFocusGame={focus.onFocusGame} />}
      <HomeReleasesPresenter part="upcoming" />
      {captures}
      <XboxTrendingRow onFocusGame={focus.onFocusGame} />
      <HomeReleasesPresenter part="week" />
      {userId && (
        <PlayingRow userId={userId} onFocusGame={focus.onFocusGame} />
      )}
      {userId && (
        <FavoritesRow userId={userId} onFocusGame={focus.onFocusGame} />
      )}
      <GenreShelf onFocusGame={focus.onFocusGame} />
      <HomeReleasesPresenter part="recent" />
      {blog === undefined ? <RecentBlogPostsPresenter /> : blog}
      {extras}
    </Stack>
  );
};

export { ConsoleHome };
