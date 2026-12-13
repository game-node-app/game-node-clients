import { cn, useUserId } from "@repo/ui";
import { AppPage } from "@/components/general/AppPage.tsx";
import { HomeActivityShelf } from "@/components/home/HomeActivityShelf";
import { useMobileCaptureUpload } from "@/components/captures/useMobileCaptureUpload";
import { IonButton, IonRefresher, IonRefresherContent } from "@ionic/react";
import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  BackToTopButton,
  buildPresenterComponent,
  CapturesFeedPageView,
  HomeEventsSection,
  HomeView,
  OnboardingHomeHeader,
  RecentBlogPostsCarousel,
  ReleaseStrip,
  TrendingGamesList,
  TrendingReviewCarousel,
  WhatToPlayHomeBlock,
} from "@repo/ui";
import { ActivityResponseDto, OnboardingFocusMode } from "@repo/wrapper/server";
import { IconCamera } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useRef } from "react";
import ActivityType = ActivityResponseDto.type;

const HomeViewPresenter = buildPresenterComponent("HomeView", HomeView);
const RecentBlogPostsPresenter = buildPresenterComponent(
  "RecentBlogPostsCarousel",
  RecentBlogPostsCarousel,
);
const HomeReleasesPresenter = buildPresenterComponent(
  "HomeReleases",
  ReleaseStrip,
);

// Entrance animation plays only on the first Home mount after the app opens.
let homeEntrancePlayed = false;

const HomePage = () => {
  const [animateEntrance] = useState(() => !homeEntrancePlayed);
  useEffect(() => {
    homeEntrancePlayed = true;
  }, []);

  const { t } = useTranslation();
  const contentRef =
    useRef<
      import("react").ComponentRef<typeof import("@ionic/react").IonContent>
    >(null);

  const queryClient = useQueryClient();

  const userId = useUserId();
  const captureUpload = useMobileCaptureUpload({ userId });
  // Routes of the features behind each onboarding focus mode (the journal is
  // per-user in the app). No user, no shortcuts: the header renders nothing.
  const onboardingFocusHrefs = userId
    ? {
        [OnboardingFocusMode.TRACK]: `/journal/${userId}`,
        [OnboardingFocusMode.BACKLOG]: `/library/${userId}`,
        [OnboardingFocusMode.COMMUNITY]: "/daily",
      }
    : {};

  const eventsSection = <HomeEventsSection />;
  const recentActivityShelf = (
    <HomeActivityShelf
      title={t("home.recentActivity")}
      seeMoreHref={"/activity"}
    />
  );
  const lastReviewsShelf = (
    <HomeActivityShelf
      title={t("home.lastReviews")}
      type={ActivityType.REVIEW}
    />
  );
  // M5: the compact Community feed carries its own title + "see all" link to
  // /captures; the camera quick entry lives in the page toolbar.
  const capturesShelf = <CapturesFeedPageView compact />;
  // The console home renders its own rows/releases/blog, so only the sections
  // it does not replace are passed through as extras.
  const platformExtras = (
    <>
      {eventsSection}
      {recentActivityShelf}
      {lastReviewsShelf}
    </>
  );

  return (
    <AppPage
      title={t("navigation.home")}
      withMenuButton
      withSearch
      endButtons={
        userId ? (
          <IonButton
            onClick={captureUpload.openUpload}
            aria-label={t("captures.common.uploadShort")}
          >
            <IconCamera size={20} aria-hidden />
          </IonButton>
        ) : undefined
      }
      contentProps={{
        ref: contentRef,
        fixedSlotPlacement: "before",
        style: {
          containerType: "inline-size",
          "--console-backdrop-pull": "var(--ion-padding, 16px)",
        },
      }}
    >
      <IonRefresher
        slot={"fixed"}
        onIonRefresh={async (evt) => {
          const promises: Promise<unknown>[] = [
            queryClient.invalidateQueries({
              queryKey: ["game", "all", "collectionType"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["recommendation"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["activities"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["comments"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["posts", "feed"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["blog"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["recap"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["captures"],
            }),
          ];

          await Promise.all(promises);

          evt.detail.complete();
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      {/*<HomeFab contentRef={contentRef} />*/}
      <BackToTopButton />
      <OnboardingHomeHeader
        focusHrefs={onboardingFocusHrefs}
        className={"mb-4"}
      />
      <HomeViewPresenter extras={platformExtras} captures={capturesShelf}>
        <Stack
          className={cn(
            "w-full gap-8 my-4",
            animateEntrance && "gn-home-enter",
          )}
        >
          {eventsSection}
          {userId && <WhatToPlayHomeBlock />}
          <TrendingGamesList />
          <TrendingReviewCarousel
            slideSize={210}
            // Tall enough for a full review plus its translation line above the
            // game row; shorter cards made those labels overlap the row.
            height={320}
            withIndicators={false}
            withControls={false}
          />
          <RecentBlogPostsPresenter />
          {capturesShelf}
          {recentActivityShelf}
          {lastReviewsShelf}
          <HomeReleasesPresenter />
        </Stack>
      </HomeViewPresenter>
      {captureUpload.modals}
    </AppPage>
  );
};

export default HomePage;
