import React, { type ReactNode, useEffect, useRef } from "react";
import type { GetServerSideProps } from "next";
import dynamic from "next/dynamic";
import {
  dehydrate,
  type DehydratedState,
  QueryClient,
} from "@tanstack/react-query";
import { Group, SimpleGrid, Stack } from "@mantine/core";
import {
  ActivityItemSkeletons,
  BackToTopButton,
  buildGameCategoryFilters,
  buildPresenterComponent,
  CenteredErrorMessage,
  cn,
  DetailsCard,
  GameSearchBar,
  GameSearchTips,
  GameSearchViewActions,
  GameView,
  GameViewLayoutOption,
  getErrorMessage,
  HomeCapturesSkeleton,
  HomeEventsSection,
  HomeGameHero,
  HomeView,
  OnboardingHomeHeader,
  prefetchHomeHero,
  RecentBlogPostsSkeleton,
  ReleaseStripSkeleton,
  TrendingReviewCarouselSkeleton,
  useAppExperience,
  useSearchGames,
  useUrlState,
  useUserId,
  WhatToPlayHomeBlock,
} from "@repo/ui";
import { useDebouncedValue, useLocalStorage } from "@mantine/hooks";
import { ActivityResponseDto, OnboardingFocusMode } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { OpenGraph } from "@/components/general/OpenGraph";
import { fetchForSeo } from "@/util/seo";
import type = ActivityResponseDto.type;

// Below-the-fold sections use direct `@repo/ui/lazy/*` subpath exports so
// `next/dynamic` does not pull the entire `@repo/ui` barrel into `/home`.
const TrendingReviewCarousel = dynamic(
  () =>
    import("@repo/ui/lazy/TrendingReviewCarousel").then(
      (mod) => mod.TrendingReviewCarousel,
    ),
  { ssr: false, loading: () => <TrendingReviewCarouselSkeleton /> },
);
const HomeCapturesSection = dynamic(
  () =>
    import("@repo/ui/lazy/HomeCapturesSection").then(
      (mod) => mod.HomeCapturesSection,
    ),
  { ssr: false, loading: () => <HomeCapturesSkeleton /> },
);
const loadRecentActivityList = () =>
  import("@repo/ui/lazy/RecentActivityList").then(
    (mod) => mod.RecentActivityList,
  );
const RecentActivityList = dynamic(loadRecentActivityList, {
  ssr: false,
  loading: () => <ActivityItemSkeletons count={10} />,
});
const RecentReviewsList = dynamic(loadRecentActivityList, {
  ssr: false,
  loading: () => <ActivityItemSkeletons count={10} type={type.REVIEW} />,
});
const LazyRecentBlogPostsCarousel = dynamic(
  () =>
    import("@repo/ui/lazy/RecentBlogPostsCarousel").then(
      (mod) => mod.RecentBlogPostsCarousel,
    ),
  { ssr: false, loading: () => <RecentBlogPostsSkeleton /> },
);
const LazyReleaseStrip = dynamic(
  () => import("@repo/ui/lazy/ReleaseStrip").then((mod) => mod.ReleaseStrip),
  { ssr: false, loading: () => <ReleaseStripSkeleton /> },
);

// Public `/home` hero data is shared across all visitors; a short in-process
// SWR cache avoids paying two upstream API round-trips on every SSR request.
const HOME_SSR_CACHE_TTL_MS = 60_000;
let cachedHomeState: { state: DehydratedState; expiresAt: number } | null =
  null;
let inflightHomeState: Promise<DehydratedState> | null = null;

function loadHomeDehydratedState(): Promise<DehydratedState> {
  if (inflightHomeState) return inflightHomeState;
  inflightHomeState = (async () => {
    const queryClient = new QueryClient();
    await fetchForSeo(() => prefetchHomeHero(queryClient));
    const state = dehydrate(queryClient);
    // Only cache when at least one query succeeded so transient upstream
    // outages don't pin an empty SSR shell for 60 s.
    if (state.queries.length > 0) {
      cachedHomeState = {
        state,
        expiresAt: Date.now() + HOME_SSR_CACHE_TTL_MS,
      };
    }
    return state;
  })().finally(() => {
    inflightHomeState = null;
  });
  return inflightHomeState;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader(
    "Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=300",
  );
  const now = Date.now();
  let dehydratedState: DehydratedState;
  if (cachedHomeState && now < cachedHomeState.expiresAt) {
    dehydratedState = cachedHomeState.state;
  } else if (cachedHomeState) {
    // Stale-while-revalidate: serve the last snapshot immediately and refresh
    // in the background so TTFB stays near 0 ms.
    dehydratedState = cachedHomeState.state;
    void loadHomeDehydratedState();
  } else {
    dehydratedState = await loadHomeDehydratedState();
  }

  return {
    props: {
      dehydratedState,
    },
  };
};

const HomeViewPresenter = buildPresenterComponent("HomeView", HomeView);
/**
 * Real destinations of each onboarding focus mode: the journal where sessions
 * are logged, the library (whose "what to play next" picker draws a game) and
 * the Daily. Slugs/routes mirror the app's navigation.
 */
const ONBOARDING_FOCUS_HREFS = {
  [OnboardingFocusMode.TRACK]: "/profile?tab=journal",
  [OnboardingFocusMode.BACKLOG]: "/library",
  [OnboardingFocusMode.COMMUNITY]: "/daily",
} as const;
const RecentBlogPostsPresenter = buildPresenterComponent(
  "RecentBlogPostsCarousel",
  () => <LazyRecentBlogPostsCarousel />,
);
const HomeReleasesPresenter = buildPresenterComponent("HomeReleases", () => (
  <LazyReleaseStrip />
));

const HomePage = () => {
  const { t } = useTranslation();
  const userId = useUserId();
  const experience = useAppExperience();

  const [layout, setLayout] = useLocalStorage<GameViewLayoutOption>({
    key: "search-game-view-layout",
    defaultValue: "grid",
    // prevents SSR errors
    getInitialValueInEffect: true,
  });

  const [searchParameters, setSearchParameters] = useUrlState({
    query: "",
    page: 1,
    includeExtraContent: false,
  });

  const [debouncedQuery] = useDebouncedValue(searchParameters.query, 500);

  // Typing collapses the hero and swaps the content under the field (home
  // sections <-> results), so the page would be left scrolled into the middle
  // of the list: each new query starts again from the top, where the field and
  // the first results are. Skipped on the first render so a reload keeps the
  // browser's scroll restoration.
  const lastScrolledQueryRef = useRef(debouncedQuery);
  useEffect(() => {
    if (lastScrolledQueryRef.current === debouncedQuery) return;
    lastScrolledQueryRef.current = debouncedQuery;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [debouncedQuery]);

  const isQueryEnabled =
    searchParameters.query != undefined && searchParameters.query.length > 2;

  const { data, isLoading, isSuccess, isError, error } = useSearchGames(
    {
      query: debouncedQuery,
      category: buildGameCategoryFilters({
        includeExtraContent: searchParameters.includeExtraContent,
        includeDlcs: searchParameters.includeExtraContent,
      }),
      page: searchParameters.page,
    },
    isQueryEnabled,
  );

  const isEmpty =
    isQueryEnabled && isSuccess && data?.data?.items?.length === 0;

  const enablePagination = (data?.pagination?.totalPages ?? 1) > 1;

  /**
   * Trending games, reviews, etc.
   */
  const extraItemsEnabled = !isQueryEnabled;
  // The sections stay mounted (hidden) during a search, so clearing it shows
  // them as they were, from the query cache, without remounting.

  const searchContent = (
    <GameView
      layout={layout}
      cols={{ base: 4, md: 6, lg: 8, "2xl": 10, "3xl": 12 }}
    >
      <GameSearchBar
        initialValue={searchParameters.query}
        onChange={(query) => {
          // a new (or cleared) query always starts from the first page
          setSearchParameters({ query, page: 1 });
        }}
      />
      <GameSearchViewActions
        includeExtraContent={searchParameters.includeExtraContent}
        onExtraContentChange={(value) =>
          setSearchParameters({ includeExtraContent: value })
        }
        onLayoutChange={setLayout}
        className={"mt-3"}
      />
      <Group className={"mt-2 justify-between w-full md:flex-nowrap"}>
        <GameSearchTips className={"w-full"} />
      </Group>

      {isQueryEnabled && isError && (
        <CenteredErrorMessage message={getErrorMessage(error)} />
      )}
      {isEmpty && (
        <CenteredErrorMessage message={t("home.noResultsTryAgain")} />
      )}
      <GameView.Content items={isQueryEnabled ? data?.data?.items : undefined}>
        <GameView.LoadingSkeletons isVisible={isQueryEnabled && isLoading} />
      </GameView.Content>
      {isQueryEnabled && enablePagination && (
        <GameView.Pagination
          className={"mt-4"}
          page={searchParameters.page}
          paginationInfo={data?.pagination}
          onPaginationChange={(page) => setSearchParameters({ page })}
        ></GameView.Pagination>
      )}
    </GameView>
  );

  const eventsSection = <HomeEventsSection />;
  const focusShortcuts = (
    <OnboardingHomeHeader
      part={"shortcuts"}
      focusHrefs={ONBOARDING_FOCUS_HREFS}
    />
  );
  const buildActivitySection = (recent: ReactNode, reviews: ReactNode) => (
    <SimpleGrid cols={{ base: 1, xs: 2 }} className={"w-full"}>
      <DetailsCard title={t("home.recentActivity")}>{recent}</DetailsCard>
      <DetailsCard title={t("home.lastReviews")}>{reviews}</DetailsCard>
    </SimpleGrid>
  );
  const activitySection = buildActivitySection(
    <RecentActivityList limit={10} />,
    <RecentReviewsList limit={10} type={type.REVIEW} />,
  );
  const capturesSection = <HomeCapturesSection />;
  // The console home renders its own rows/releases/blog, so only the sections
  // it does not replace are passed through as extras.
  const platformExtras = (
    <>
      {focusShortcuts}
      {eventsSection}
      {activitySection}
    </>
  );

  return (
    <div
      className={"contents"}
      data-xbox-focus-color={experience === "console" ? "true" : undefined}
    >
      <OpenGraph title={"GameNode"} />
      {/* Above the hero's full-bleed artwork, which is painted under it. */}
      <OnboardingHomeHeader
        part={"resume"}
        focusHrefs={ONBOARDING_FOCUS_HREFS}
        className={"relative z-10 mb-4"}
      />
      <HomeViewPresenter
        search={searchContent}
        extras={extraItemsEnabled ? platformExtras : undefined}
        captures={extraItemsEnabled ? capturesSection : undefined}
      >
        <Stack mih={"100%"} pos={"relative"} className="mb-8">
          <BackToTopButton />
          {/* Same full-bleed banner as the console (Xbox) home. Searching
              collapses it to the search field, like the plain home search. */}
          <HomeGameHero search={searchContent} searching={isQueryEnabled} />
          <Stack className={"w-full items-center gap-xs"}>
            {/* Mantine's display wins over the `hidden` attribute: hide with a class. */}
            <Stack
              w={"100%"}
              h={"100%"}
              justify={"center"}
              align={"center"}
              mt={"1rem"}
              gap={40}
              aria-hidden={!extraItemsEnabled || undefined}
              className={cn(!extraItemsEnabled && "!hidden")}
            >
              {focusShortcuts}
              {eventsSection}
              {userId && <WhatToPlayHomeBlock />}
              {/* Every section mounts with the page and starts its request
                  then, in parallel with everything else that is below the
                  fold: by the time the visitor scrolls down the answer is
                  usually in the cache. The `next/dynamic` imports above still
                  keep each section's code out of the initial bundle, and their
                  `loading` skeletons still cover the chunk arriving late. */}
              <TrendingReviewCarousel />
              <RecentBlogPostsPresenter />
              {capturesSection}
              {activitySection}
              <HomeReleasesPresenter />
            </Stack>
          </Stack>
        </Stack>
      </HomeViewPresenter>
    </div>
  );
};

export default HomePage;
