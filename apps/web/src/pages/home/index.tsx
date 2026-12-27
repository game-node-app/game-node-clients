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
  authClient,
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
  HomeEventsSection,
  HomeGameHero,
  HomeV5Activity,
  HomeV5Blog,
  HomeDailyTeasers,
  HomeV5BringGames,
  HomeV5Captures,
  HomeV5ContextualShortcut,
  HomeV5DailyCard,
  HomeV5DailyRanking,
  HomeV5FirstVisitHero,
  HomeV5Guild,
  HomeV5Hero,
  HomeV5HeroSearch,
  HomeV5RecentReviews,
  HomeV5Trending,
  HomeV5VisitorHero,
  HomeV5WhatToPlay,
  HomeView,
  OnboardingHomeHeader,
  prefetchHomeHero,
  RecentBlogPostsSkeleton,
  ReleaseStripSkeleton,
  TrendingReviewCarouselSkeleton,
  useAppExperience,
  useHomeV5HeroFocus,
  useLibrarySummary,
  useMediaQueryValue,
  useSearchGames,
  useUrlState,
  useUserId,
  useV5WideTier,
  WhatToPlayHomeBlock,
} from "@repo/ui";
import { useDebouncedValue, useLocalStorage } from "@mantine/hooks";
import { ActivityResponseDto, OnboardingFocusMode } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { OpenGraph } from "@/components/general/OpenGraph";
import { fetchForSeo } from "@/util/seo";
const type = ActivityResponseDto.type;

// Below-the-fold sections use direct `@repo/ui/lazy/*` subpath exports so
// `next/dynamic` does not pull the entire `@repo/ui` barrel into `/home`.
const TrendingReviewCarousel = dynamic(
  () =>
    import("@repo/ui/lazy/TrendingReviewCarousel").then(
      (mod) => mod.TrendingReviewCarousel,
    ),
  { ssr: false, loading: () => <TrendingReviewCarouselSkeleton /> },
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

/** Console (Xbox) experience: unchanged pre-V5 composition. */
/**
 * The Daily invitations side by side in the main column: stacked in the side
 * one they made it far taller and left a blank under the main sections.
 */
const DailyTeaserRow = () => (
  <div className={"grid gap-4 empty:hidden md:grid-cols-2"}>
    <HomeDailyTeasers />
  </div>
);

const ConsoleHomePage = () => {
  const { t } = useTranslation();
  const userId = useUserId();
  const phoneLayout = useHomeV5PhoneLayout();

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
  // The console home renders its own rows/releases/blog, so only the sections
  // it does not replace are passed through as extras.
  const platformExtras = <>{focusShortcuts}</>;
  const communitySection = (
    <div className={"flex w-full flex-col gap-8 md:gap-12 lg:flex-row"}>
      <div className={"flex min-w-0 flex-1 flex-col gap-8 md:gap-12"}>
        <HomeV5WhatToPlay layout={phoneLayout} />
        <DailyTeaserRow />
        <HomeV5Captures layout={phoneLayout} title={t("navigation.explore")} />
        <HomeV5RecentReviews />
        <HomeV5Blog layout={phoneLayout} placement={"main"} />
      </div>
      <aside className={"flex w-full shrink-0 flex-col gap-7 lg:w-[336px]"}>
        {userId ? (
          <HomeV5DailyCard layout={phoneLayout} />
        ) : (
          <HomeV5DailyRanking layout={phoneLayout} />
        )}
        <HomeV5Guild layout={phoneLayout} />
        <HomeV5ContextualShortcut layout={phoneLayout} />
        <HomeV5Activity layout={phoneLayout} fill />
      </aside>
    </div>
  );

  return (
    <div className={"contents"} data-xbox-focus-color={"true"}>
      {/* Above the hero's full-bleed artwork, which is painted under it. */}
      <OnboardingHomeHeader
        part={"resume"}
        focusHrefs={ONBOARDING_FOCUS_HREFS}
        className={"relative z-10 mb-4"}
      />
      <HomeViewPresenter
        search={searchContent}
        events={extraItemsEnabled ? eventsSection : undefined}
        extras={extraItemsEnabled ? platformExtras : undefined}
        captures={extraItemsEnabled ? communitySection : undefined}
        blog={null}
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
              <HomeV5Captures layout={phoneLayout} />
              {activitySection}
              <HomeReleasesPresenter />
            </Stack>
          </Stack>
        </Stack>
      </HomeViewPresenter>
    </div>
  );
};

const FIRST_VISIT_MAX_GAMES = 5;

/**
 * Phones (below `sm`) have no web frame: the sections that only fit side by
 * side on web take their mobile frame (M2/M3) there.
 */
function useHomeV5PhoneLayout(): "web" | "mobile" {
  return useMediaQueryValue("(max-width: 47.99em)", false) ? "mobile" : "web";
}

type HomeV5Variant = "loading" | "visitor" | "firstVisit" | "signedIn";

/**
 * Home V5 state per frame: visitor (W2/W2b), first visit (W3: signed in with
 * fewer than 5 shelf games) or signed in (W1). Waits for the session and, when
 * signed in, for the library summary so the page never flashes the wrong hero.
 */
function useHomeV5Variant(userId: string | undefined): HomeV5Variant {
  const session = authClient.useSession();
  const library = useLibrarySummary({ ownerId: userId, enabled: !!userId });

  if (!userId) {
    return session.isPending ? "loading" : "visitor";
  }
  if (library.isPending) return "loading";
  if (library.isError || library.data == null) return "signedIn";
  return library.data.total < FIRST_VISIT_MAX_GAMES ? "firstVisit" : "signedIn";
}

type HomeV5BodyVariant = Exclude<HomeV5Variant, "loading">;

function HomeV5Body({
  variant,
  trendingHidden = false,
}: {
  variant: HomeV5BodyVariant;
  trendingHidden?: boolean;
}) {
  const visitor = variant === "visitor";
  const phoneLayout = useHomeV5PhoneLayout();
  const wideTier = useV5WideTier();
  // At wide/ultrawide (1760/2080) a full-width event card would only stretch;
  // beside the side column it shares the main width with the other sections.
  // Base and large keep it full width above the columns.
  const eventsInMainColumn = wideTier === "wide" || wideTier === "ultrawide";

  return (
    <div className={"flex w-full flex-col gap-12"}>
      {/* No fixed layout: on phones the section switches to its mobile cards. */}
      {!eventsInMainColumn && <HomeEventsSection />}
      {/* Main 896 / side 336 with a 48 gap at the 1280 Figma base width
          (W1-W3); the main column takes the extra width at wide/ultrawide
          tiers. The columns stretch so the activity list can fill the side
          one. */}
      <div className={"flex w-full flex-col gap-12 lg:flex-row"}>
        <div className={"flex min-w-0 flex-1 flex-col gap-12"}>
          {eventsInMainColumn && <HomeEventsSection />}
          {visitor ? (
            <>
              <HomeV5Trending layout={phoneLayout} />
              <HomeV5BringGames layout={phoneLayout} />
              <HomeV5Captures layout={phoneLayout} />
              <HomeV5RecentReviews />
            </>
          ) : variant === "firstVisit" ? (
            <>
              <HomeV5Trending layout={phoneLayout} />
              <DailyTeaserRow />
              <HomeV5Captures layout={phoneLayout} />
              <HomeV5RecentReviews />
              <HomeV5Blog layout={"web"} placement={"main"} />
            </>
          ) : (
            <>
              <HomeV5WhatToPlay layout={"web"} />
              <DailyTeaserRow />
              <HomeV5Trending layout={phoneLayout} hidden={trendingHidden} />
              <HomeV5Captures layout={phoneLayout} />
              <HomeV5RecentReviews />
              <HomeV5Blog layout={"web"} placement={"main"} />
            </>
          )}
        </div>
        {/* Below `lg` the side column moves under the main one as two columns;
            an odd last section takes the whole row. */}
        <aside
          className={
            "grid w-full shrink-0 grid-cols-1 items-start gap-7 sm:grid-cols-2 sm:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 lg:flex lg:w-[336px] lg:flex-col"
          }
        >
          {visitor ? (
            <>
              <HomeV5DailyRanking layout={"web"} />
              <HomeV5Guild layout={"web"} />
              <HomeV5Blog layout={"web"} />
              <HomeV5Activity layout={"web"} fill />
            </>
          ) : (
            <>
              <HomeV5DailyCard layout={"web"} />
              <HomeV5Guild layout={"web"} />
              <HomeV5ContextualShortcut layout={"web"} />
              <HomeV5Activity layout={"web"} fill />
            </>
          )}
        </aside>
      </div>
      {/* Full width: the 30-day release strip with the month calendar on demand. */}
      <HomeReleasesPresenter />
    </div>
  );
}

/**
 * Signed-in (W1) sections need the hero's focus source so "Em alta esta semana"
 * hides when the hero already falls back to trending.
 */
function HomeV5SignedInBody() {
  const { isTrendingFallback } = useHomeV5HeroFocus();
  return (
    <HomeV5Body variant={"signedIn"} trendingHidden={isTrendingFallback} />
  );
}

function HomeV5LoadingSkeleton() {
  return (
    <div
      data-slot={"home-v5-skeleton"}
      aria-busy={"true"}
      className={"flex w-full animate-pulse flex-col"}
    >
      <div className={"h-[440px] w-full rounded-xl bg-paper-1"} />
      <div className={"mt-4 h-11 w-full rounded-lg bg-paper-3"} />
      <div className={"mt-12 flex flex-col gap-12 lg:flex-row lg:items-start"}>
        <div className={"flex min-w-0 flex-1 flex-col gap-12"}>
          <div className={"h-[256px] w-full rounded-xl bg-paper-1"} />
          <div className={"h-[272px] w-full rounded-xl bg-paper-1"} />
          <div className={"h-[160px] w-full rounded-xl bg-paper-1"} />
        </div>
        <aside className={"flex w-full shrink-0 flex-col gap-7 lg:w-[336px]"}>
          <div className={"h-[273px] w-full rounded-xl bg-paper-1"} />
          <div className={"h-[280px] w-full rounded-xl bg-paper-1"} />
          <div className={"h-[140px] w-full rounded-xl bg-paper-1"} />
        </aside>
      </div>
    </div>
  );
}

/** Default experience (GameNode and Ruins): Home V5 composition. */
const V5HomePage = () => {
  const { t } = useTranslation();
  const userId = useUserId();
  const variant = useHomeV5Variant(userId);
  const phoneLayout = useHomeV5PhoneLayout();

  const [layout] = useLocalStorage<GameViewLayoutOption>({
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

  // Same scroll reset as the console home: a new query starts at the top,
  // where the field and the first results are. Skipped on the first render so
  // a reload keeps the browser's scroll restoration.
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

  const searchBlock = (
    <HomeV5HeroSearch
      initialValue={searchParameters.query}
      onChange={(query) => {
        // a new (or cleared) query always starts from the first page
        setSearchParameters({ query, page: 1 });
      }}
      includeExtraContent={searchParameters.includeExtraContent}
      onExtraContentChange={(value) =>
        setSearchParameters({ includeExtraContent: value })
      }
    />
  );

  const searchResults = (
    <GameView
      layout={layout}
      cols={{ base: 4, md: 6, lg: 8, "2xl": 10, "3xl": 12 }}
    >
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
        />
      )}
    </GameView>
  );

  return (
    // From `md`, cancels the shell Container's 16px inline padding so the composition can
    // use the container width: up to 1408px below `2xl`, 1760px at `2xl` and
    // 2080px at `3xl` (main 896 + gap 48 + side 336 at the base width).
    <div className={"md:-mx-4"}>
      <BackToTopButton />
      {variant === "loading" ? (
        <HomeV5LoadingSkeleton />
      ) : (
        <>
          {variant === "visitor" ? (
            <>
              <div
                className={cn(
                  isQueryEnabled
                    ? "hidden"
                    : // Pull the hero box to the page top so its backdrop art
                      // paints under the transparent shell header, and give
                      // the padding back so the content keeps its offset.
                      "mt-[calc(-1*(var(--app-shell-header-offset,0px)+var(--app-shell-padding,0px)))] [&>section]:pt-[calc(var(--app-shell-header-offset,0px)+var(--app-shell-padding,0px)+18px)]",
                )}
                aria-hidden={isQueryEnabled || undefined}
              >
                <HomeV5VisitorHero layout={phoneLayout} />
              </div>
              <div className={cn(isQueryEnabled ? "pt-0" : "mt-12")}>
                {searchBlock}
              </div>
            </>
          ) : variant === "firstVisit" ? (
            <div
              className={cn(
                !isQueryEnabled &&
                  // Same full-bleed pull as the visitor and signed-in heroes.
                  "mt-[calc(-1*(var(--app-shell-header-offset,0px)+var(--app-shell-padding,0px)))] [&>section]:pt-[calc(var(--app-shell-header-offset,0px)+var(--app-shell-padding,0px)+22px)]",
              )}
            >
              <HomeV5FirstVisitHero
                layout={phoneLayout}
                search={searchBlock}
                searchActive={isQueryEnabled}
              />
            </div>
          ) : (
            <HomeV5Hero
              layout={phoneLayout}
              search={searchBlock}
              searchActive={isQueryEnabled}
            />
          )}

          {isQueryEnabled && (
            <section data-slot={"home-v5-search-results"} className={"mt-6"}>
              {searchResults}
            </section>
          )}

          <div
            data-slot={"home-v5-sections"}
            aria-hidden={isQueryEnabled || undefined}
            className={cn("mt-12", isQueryEnabled && "hidden")}
          >
            {variant === "signedIn" ? (
              <HomeV5SignedInBody />
            ) : (
              <HomeV5Body
                variant={variant === "visitor" ? "visitor" : "firstVisit"}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
};

const HomePage = () => {
  const experience = useAppExperience();

  return (
    <>
      <OpenGraph title={"GameNode"} />
      {experience === "console" ? <ConsoleHomePage /> : <V5HomePage />}
    </>
  );
};

export default HomePage;
