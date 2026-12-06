import React from "react";
import dynamic from "next/dynamic";
import { SimpleGrid, Stack } from "@mantine/core";
import {
  BackToTopButton,
  buildPresenterComponent,
  DetailsCard,
  GameSearchBar,
  HomeActivityShelf,
  HomeEventsSection,
  HomeView,
  RecentActivityList,
  RecentBlogPostsCarousel,
  RecommendationCarousel,
  ReleaseStrip,
  TrendingReviewCarousel,
  useAppExperience,
  useUserId,
} from "@repo/ui";
import { useMediaQuery } from "@mantine/hooks";
import { useRouter } from "next/router";
import { Activity } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import type = Activity.type;

// The hero lives in the console experience folder, so it stays out of the shared bundle.
const ConsoleHero = dynamic(() => import("@repo/ui/theme/console-hero"));

const HomeViewPresenter = buildPresenterComponent("HomeView", HomeView);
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
  const isDesktop = useMediaQuery("(min-width: 62em)", false);
  const experience = useAppExperience();

  const router = useRouter();

  // The home only starts the search: the results live on the search page.
  const searchContent = (
    <GameSearchBar
      submitOnly
      onChange={(query) => {
        const trimmed = query.trim();
        if (trimmed.length === 0) return;
        router.push(`/search?query=${encodeURIComponent(trimmed)}`);
      }}
    />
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
  // Below md the shelves replace the activity cards, as in the mobile app.
  const recentActivityShelf = (
    <HomeActivityShelf
      title={t("home.recentActivity")}
      seeMoreHref={"/activity"}
    />
  );
  const lastReviewsShelf = (
    <HomeActivityShelf title={t("home.lastReviews")} type={type.REVIEW} />
  );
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
        extras={platformExtras}
      >
        <Stack mih={"100%"} pos={"relative"} className="mb-8">
          <BackToTopButton />
          <Stack className={"w-full items-center gap-xs"}>
            {/* Desktop: hero (with the search and its results panel) + sections. Below md the page matches the mobile app (see apps/mobile/src/pages/home.tsx). */}
            <div className="hidden w-full md:block">
              {isDesktop && <ConsoleHero search={searchContent} />}
              <Stack
                w={"100%"}
                h={"100%"}
                justify={"center"}
                align={"center"}
                mt={"1rem"}
                gap={40}
                className="motion-safe:animate-gn-fade-up"
              >
                {eventsSection}
                {userId && <RecommendationCarousel criteria="played" />}
                <TrendingReviewCarousel />
                <RecentBlogPostsPresenter />
                {activitySection}
                <HomeReleasesPresenter />
              </Stack>
            </div>
            <Stack className="my-4 w-full gap-8 md:hidden">
              {!isDesktop && <ConsoleHero />}
              {eventsSection}
              {userId && <RecommendationCarousel criteria="finished" />}
              <TrendingReviewCarousel
                slideSize={210}
                height={320}
                withIndicators={false}
                withControls={false}
              />
              <RecentBlogPostsPresenter />
              {recentActivityShelf}
              {lastReviewsShelf}
              <HomeReleasesPresenter />
            </Stack>
          </Stack>
        </Stack>
      </HomeViewPresenter>
    </div>
  );
};

export default HomePage;
