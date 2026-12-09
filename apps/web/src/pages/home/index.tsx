import React, { useEffect, useRef, useState } from "react";
import { Group, SimpleGrid, Stack } from "@mantine/core";
import {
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
  HomeCapturesSection,
  HomeEventsSection,
  HomeGameHero,
  HomeView,
  RecentActivityList,
  RecentBlogPostsCarousel,
  ReleaseStrip,
  TrendingReviewCarousel,
  useAppExperience,
  useSearchGames,
  useUrlState,
  useUserId,
  WhatToPlayHomeBlock,
} from "@repo/ui";
import { useDebouncedValue, useLocalStorage } from "@mantine/hooks";
import { Activity } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import type = Activity.type;

const HomeViewPresenter = buildPresenterComponent("HomeView", HomeView);
/** Search results shown as the hero's cards; the list shows the rest. */
const HERO_SEARCH_GAMES = 10;
const RecentBlogPostsPresenter = buildPresenterComponent(
  "RecentBlogPostsCarousel",
  RecentBlogPostsCarousel,
);
const HomeReleasesPresenter = buildPresenterComponent(
  "HomeReleases",
  ReleaseStrip,
);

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

  // Typing swaps the content under the field (home sections <-> results), so
  // the page would be left scrolled into the middle of the list: each new query
  // starts again from the top, where the hero and the field are. Skipped on the
  // first render so a reload keeps the browser's scroll restoration.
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

  // While searching, the first results become the hero's cards and the list
  // below continues with the rest of the page.
  const searchItems = isQueryEnabled ? data?.data?.items : undefined;
  const heroSearchGameIds = searchItems
    ?.slice(0, HERO_SEARCH_GAMES)
    .map((item) => item.id)
    .filter((id): id is number => typeof id === "number");
  const listSearchItems = searchItems?.slice(HERO_SEARCH_GAMES);

  /**
   * Trending games, reviews, etc.
   */
  const extraItemsEnabled = !isQueryEnabled;
  // The sections stay mounted (hidden) during a search, so clearing it shows
  // them as they were, from the query cache, without remounting. Their entrance
  // animation only plays on the first visit, not each time a search ends
  // (showing a `display: none` box again would replay it).
  const [playIntro, setPlayIntro] = useState(true);
  if (isQueryEnabled && playIntro) setPlayIntro(false);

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
      <GameView.Content items={listSearchItems} listVariant={"compact"}>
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
  const activitySection = (
    <SimpleGrid cols={{ base: 1, xs: 2 }} className={"w-full"}>
      <DetailsCard title={t("home.recentActivity")}>
        <RecentActivityList limit={10} />
      </DetailsCard>
      <DetailsCard title={t("home.lastReviews")}>
        <RecentActivityList limit={10} type={type.REVIEW} />
      </DetailsCard>
    </SimpleGrid>
  );
  const capturesSection = <HomeCapturesSection />;
  // The console home renders its own rows/releases/blog, so only the sections
  // it does not replace are passed through as extras.
  const platformExtras = (
    <>
      {eventsSection}
      {activitySection}
    </>
  );

  return (
    <div
      className={"contents"}
      data-xbox-focus-color={experience === "console" ? "true" : undefined}
    >
      <HomeViewPresenter
        search={searchContent}
        extras={extraItemsEnabled ? platformExtras : undefined}
        captures={extraItemsEnabled ? capturesSection : undefined}
      >
        <Stack mih={"100%"} pos={"relative"} className="mb-8">
          <BackToTopButton />
          {/* Same full-bleed banner as the console (Xbox) home. */}
          <HomeGameHero
            search={searchContent}
            searching={isQueryEnabled}
            searchGameIds={heroSearchGameIds}
          />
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
              className={cn(
                !extraItemsEnabled && "!hidden",
                playIntro && "motion-safe:animate-gn-fade-up",
              )}
            >
              {eventsSection}
              {userId && <WhatToPlayHomeBlock />}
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
