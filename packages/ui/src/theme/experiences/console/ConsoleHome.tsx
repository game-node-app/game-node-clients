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
} from "./ConsoleHero";
import { ConsoleReviewRow } from "./ConsoleReviewRow";
import classes from "./ConsoleHome.module.css";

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
 * pack can override them); `captures` follows the trending reviews row and
 * `extras` keeps platform-only sections such as events and activities. The
 * rest of `children` is intentionally not rendered: the console composition
 * replaces those sections instead of duplicating them.
 */
const ConsoleHome = ({ search, extras, captures }: HomeViewProps) => {
  const userId = useUserId();
  const focus = useConsoleHeroFocus();

  return (
    <Stack className={classes.home} data-console-home>
      <ConsoleHero focus={focus} search={search} />
      {userId && <ConsoleTrendingRow onFocusGame={focus.onFocusGame} />}
      {userId && <RecommendedRow onFocusGame={focus.onFocusGame} />}
      <ConsoleReviewRow />
      {captures}
      <HomeReleasesPresenter />
      <RecentBlogPostsPresenter />
      {extras}
    </Stack>
  );
};

export { ConsoleHome };
