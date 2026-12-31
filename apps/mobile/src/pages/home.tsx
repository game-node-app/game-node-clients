import { cn, useAppExperience, useUserId, TitleHomeIcon } from "@repo/ui";
import {
  authClient,
  BackToTopButton,
  buildPresenterComponent,
  CapturesFeedPageView,
  HomeEventsSection,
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
  HomeV5RecentReviews,
  HomeV5Trending,
  HomeV5VisitorHero,
  HomeV5WhatToPlay,
  HomeView,
  OnboardingHomeHeader,
  RecentBlogPostsCarousel,
  ReleaseStrip,
  TrendingGamesList,
  TrendingReviewCarousel,
  useHomeV5HeroFocus,
  useLibrarySummary,
  WhatToPlayHomeBlock,
} from "@repo/ui";
import { AppPage } from "@/components/general/AppPage.tsx";
import { ConsoleHomeProfile } from "@/components/home/ConsoleHomeProfile";
import { HomeActivityShelf } from "@/components/home/HomeActivityShelf";
import { HomeV5MobileTopbar } from "@/components/home/HomeV5MobileTopbar";
import homeV5Styles from "@/components/home/home-v5.module.css";
import { useMobileCaptureUpload } from "@/components/captures/useMobileCaptureUpload";
import { IonButton, IonRefresher, IonRefresherContent } from "@ionic/react";
import { Skeleton, Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { ActivityResponseDto, OnboardingFocusMode } from "@repo/wrapper/server";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { IconCamera } from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const HomeViewPresenter = buildPresenterComponent("HomeView", HomeView);
const RecentBlogPostsPresenter = buildPresenterComponent(
  "RecentBlogPostsCarousel",
  RecentBlogPostsCarousel,
);
const HomeReleasesPresenter = buildPresenterComponent(
  "HomeReleases",
  ReleaseStrip,
);

/** Same threshold as `HomeV5FirstVisitHero`/`HomeV5DailyCard`/Guild first visit. */
const FIRST_VISIT_MAX_GAMES = 5;

/**
 * Reads the Home V5 blocks share; pull-to-refresh invalidates each root so the
 * hero, Daily, events, trending, captures, rails and library state refresh.
 */
const HOME_REFRESH_QUERY_KEYS: readonly (readonly unknown[])[] = [
  ["library"],
  ["game", "all", "collectionType"],
  ["recommendation"],
  ["statistics", "trending"],
  ["activities"],
  ["activity"],
  ["captures"],
  ["comments"],
  ["feed"],
  ["blog"],
  ["recap"],
  ["awards"],
  ["daily"],
  ["guild"],
  ["playtime"],
  ["connections"],
  ["onboarding"],
  ["achievements"],
  ["userProfile"],
];

function refreshHomeQueries(queryClient: QueryClient) {
  return Promise.all(
    HOME_REFRESH_QUERY_KEYS.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey: [...queryKey] }),
    ),
  );
}

// Entrance animation plays only on the first Home mount after the app opens.
let homeEntrancePlayed = false;

function useHomeEntranceAnimation() {
  const [animateEntrance] = useState(() => !homeEntrancePlayed);
  useEffect(() => {
    homeEntrancePlayed = true;
  }, []);
  return animateEntrance;
}

/** Console experience (Xbox theme): same sections, same order as the web phone Home. */
const ConsoleHomePage = () => {
  const animateEntrance = useHomeEntranceAnimation();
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
      type={ActivityResponseDto.type.REVIEW}
    />
  );
  // M5: the compact Community feed carries its own title + "see all" link to
  // /captures; the camera quick entry lives in the page toolbar.
  const capturesShelf = <CapturesFeedPageView compact />;
  // Mirrors the web console Home below `lg`: main column first, side one after.
  const communitySection = (
    <div className={"flex w-full flex-col gap-8"}>
      {userId && <HomeV5WhatToPlay layout={"mobile"} />}
      <HomeDailyTeasers />
      <HomeV5Captures
        layout={"mobile"}
        title={t("navigation.explore")}
        onUpload={userId ? captureUpload.openUpload : undefined}
      />
      <HomeV5RecentReviews />
      <HomeV5Blog layout={"mobile"} placement={"main"} />
      {userId ? (
        <HomeV5DailyCard layout={"mobile"} />
      ) : (
        <HomeV5DailyRanking layout={"mobile"} />
      )}
      <HomeV5Guild layout={"mobile"} />
      <HomeV5ContextualShortcut layout={"mobile"} />
      <HomeV5Activity layout={"mobile"} />
    </div>
  );

  return (
    <AppPage
      titleIcon={TitleHomeIcon}
      title={t("navigation.home")}
      withMenuButton
      startContent={
        userId ? <ConsoleHomeProfile userId={userId} /> : undefined
      }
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
          await refreshHomeQueries(queryClient);
          evt.detail.complete();
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      {/*<HomeFab contentRef={contentRef} />*/}
      <BackToTopButton stackAboveFab={false} />
      <OnboardingHomeHeader
        focusHrefs={onboardingFocusHrefs}
        className={"mb-4"}
      />
      <HomeViewPresenter
        events={eventsSection}
        captures={communitySection}
        blog={null}
      >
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

interface CaptureUploadControls {
  openUpload: () => void;
  modals: ReactNode;
}

const HomeV5Events = () => <HomeEventsSection layout={"mobile"} />;

/**
 * M1: signed in with 5+ shelf games. The hero also renders while the library
 * count loads, so its art never waits for that read.
 */
const SignedInHome = ({
  captureUpload,
  libraryPending,
}: {
  captureUpload: CaptureUploadControls;
  libraryPending: boolean;
}) => {
  return (
    <>
      {/* A small library swaps this hero for the first-visit one, which would
          close any dialog opened from it: it takes no input until then. */}
      <div className={"contents"} inert={libraryPending}>
        <HomeV5Hero layout={"mobile"} />
      </div>
      {libraryPending ? (
        <HomeV5SectionsLoading />
      ) : (
        <SignedInSections captureUpload={captureUpload} />
      )}
    </>
  );
};

const SignedInSections = ({
  captureUpload,
}: {
  captureUpload: CaptureUploadControls;
}) => {
  const { isTrendingFallback } = useHomeV5HeroFocus();

  return (
    <>
      <HomeV5DailyCard layout={"mobile"} />
      <HomeDailyTeasers />
      <HomeV5Events />
      <HomeV5WhatToPlay layout={"mobile"} />
      <HomeV5Guild layout={"mobile"} />
      <HomeV5ContextualShortcut layout={"mobile"} />
      <HomeV5Trending layout={"mobile"} hidden={isTrendingFallback} />
      <HomeV5Captures layout={"mobile"} onUpload={captureUpload.openUpload} />
      <HomeV5RecentReviews />
      <HomeV5Blog layout={"mobile"} placement={"main"} />
      <HomeV5Activity layout={"mobile"} />
      <HomeReleasesPresenter />
    </>
  );
};

/** M3: signed in with fewer than 5 shelf games. */
const FirstVisitHome = ({
  captureUpload,
}: {
  captureUpload: CaptureUploadControls;
}) => {
  return (
    <>
      <HomeV5FirstVisitHero layout={"mobile"} />
      <HomeV5DailyCard layout={"mobile"} />
      <HomeDailyTeasers />
      <HomeV5Events />
      <HomeV5Guild layout={"mobile"} />
      <HomeV5ContextualShortcut layout={"mobile"} />
      <HomeV5Trending layout={"mobile"} />
      <HomeV5Captures layout={"mobile"} onUpload={captureUpload.openUpload} />
      <HomeV5RecentReviews />
      <HomeV5Blog layout={"mobile"} placement={"main"} />
      <HomeV5Activity layout={"mobile"} />
      <HomeReleasesPresenter />
    </>
  );
};

/** M2/M2b: visitor. The visitor hero carries the Daily playable and its CTA. */
const VisitorHome = () => {
  return (
    <>
      <HomeV5VisitorHero layout={"mobile"} />
      <HomeV5Trending layout={"mobile"} />
      <HomeV5Events />
      <HomeV5DailyRanking layout={"mobile"} />
      <HomeV5BringGames layout={"mobile"} />
      <HomeV5Captures layout={"mobile"} />
      <HomeV5RecentReviews />
      <HomeV5Guild layout={"mobile"} />
      <HomeV5Blog layout={"mobile"} placement={"main"} />
      <HomeV5Activity layout={"mobile"} />
      <HomeReleasesPresenter />
    </>
  );
};

const HomeV5SectionsLoading = () => (
  <div
    data-testid={"home-v5-sections-skeleton"}
    aria-busy={"true"}
    className={homeV5Styles.stack}
  >
    <Skeleton height={273} radius={12} />
    <Skeleton height={140} radius={12} />
  </div>
);

const HomeV5Loading = () => (
  <div
    data-testid={"home-v5-skeleton"}
    aria-busy={"true"}
    className={homeV5Styles.stack}
  >
    <Skeleton height={300} radius={12} />
    <HomeV5SectionsLoading />
  </div>
);

/** Default experience (GameNode and Ruins themes): Home V5 (Figma 10/12). */
const HomeV5Page = () => {
  const animateEntrance = useHomeEntranceAnimation();
  const session = authClient.useSession();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const captureUpload = useMobileCaptureUpload({ userId });
  const librarySummary = useLibrarySummary({
    ownerId: userId,
    enabled: !!userId,
  });

  const sessionPending = session.isPending;
  const libraryPending = !!userId && librarySummary.isLoading;
  const loading = sessionPending || libraryPending;
  const isFirstVisit =
    !!userId &&
    librarySummary.data != undefined &&
    librarySummary.data.total < FIRST_VISIT_MAX_GAMES;
  const topbarState = loading
    ? "loading"
    : !userId
      ? "visitor"
      : isFirstVisit
        ? "firstVisit"
        : "signedIn";

  const sessionUser = session.data?.user;
  const userInitial = (sessionUser?.name ?? sessionUser?.email ?? "")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <AppPage
      topbar={
        <HomeV5MobileTopbar
          state={topbarState}
          userId={userId}
          userInitial={userInitial}
          onCamera={captureUpload.openUpload}
        />
      }
      contentProps={{
        fixedSlotPlacement: "before",
        style: {
          containerType: "inline-size",
          "--gn-home-v5-top-space":
            "calc(var(--ion-safe-area-top, 0px) + 60px)",
          "--padding-top": "var(--gn-home-v5-top-space)",
          "--console-backdrop-pull": "var(--gn-home-v5-top-space)",
        },
      }}
    >
      <IonRefresher
        slot={"fixed"}
        onIonRefresh={async (evt) => {
          await refreshHomeQueries(queryClient);
          evt.detail.complete();
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      <BackToTopButton stackAboveFab={false} />
      {sessionPending ? (
        <HomeV5Loading />
      ) : (
        <div
          className={cn(homeV5Styles.stack, animateEntrance && "gn-home-enter")}
        >
          {!userId ? (
            <VisitorHome />
          ) : isFirstVisit ? (
            <FirstVisitHome captureUpload={captureUpload} />
          ) : (
            <SignedInHome
              captureUpload={captureUpload}
              libraryPending={libraryPending}
            />
          )}
        </div>
      )}
      {captureUpload.modals}
    </AppPage>
  );
};

const HomePage = () => {
  const experience = useAppExperience();

  if (experience === "console") {
    return <ConsoleHomePage />;
  }

  return <HomeV5Page />;
};

export default HomePage;
