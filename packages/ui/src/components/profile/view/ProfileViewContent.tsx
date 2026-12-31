import {
  LibraryHiddenState,
  useIsLibraryHidden,
  useUserLibrary,
  useUserProfile,
} from "#@/components";
import { useCollectionEntriesForUserId } from "#@/components/collection/collection-entry/hooks/useCollectionEntriesForUserId";
import { useObtainedGameAchievements } from "#@/components/game/achievement/hooks/useObtainedGameAchievements";
import { filterVisibleCollections } from "#@/components/library/util/filterVisibleCollections";
import { usePostList } from "#@/components/feed/hooks/usePostList";
import { useProfileReviewsFeed } from "#@/components/review/feed/useProfileReviewsFeed";
import { ProfileUserInfoWithBanner } from "#@/components/profile/view/ProfileUserInfoWithBanner";
import { ProfileViewNavbarItem } from "#@/components/profile/view/navbar/ProfileViewNavbarItem";
import { ProfileViewMainPage } from "#@/components/profile/view/pages/ProfileViewMainPage";
import { useUserCapturesSummary } from "#@/components/captures/hooks/useUserCapturesSummary";
import { useRouter } from "#@/util";
import { buildPresenterComponent } from "#@/context";
import { Box, Button, Divider, Stack } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import { PageHeading } from "#@/components/general/PageHeading";
import { TitleAchievementsIcon } from "#@/components/general/icons/title/TitleAchievementsIcon";
import { TitleCollectionsIcon } from "#@/components/general/icons/title/TitleCollectionsIcon";
import { TitleJournalIcon } from "#@/components/general/icons/title/TitleJournalIcon";
import { IconArrowLeft } from "@tabler/icons-react";
import { lazy, Suspense, useEffect, useRef } from "react";
import { PageSkeleton } from "#@/components/general/PageSkeleton";

/**
 * The non-main tabs each pull in their own heavy dependencies (charts, d3,
 * Tiptap, dnd-kit, the cropper), so they are split into their own chunks and
 * only loaded when that tab is opened. The profile page itself ships without
 * them. Imports go straight to the module (not the `#@/components` barrel) so
 * the bundler can actually split them.
 */
const LazyProfileGamesListView = lazy(() =>
  import("#@/components/profile/view/pages/ProfileGamesListView").then((m) => ({
    default: m.ProfileGamesListView,
  })),
);
const LazyProfileReviewListView = lazy(() =>
  import("#@/components/profile/review/ProfileReviewListView").then((m) => ({
    default: m.ProfileReviewListView,
  })),
);
const LazyProfileCapturesPageView = lazy(() =>
  import("#@/components/captures/CapturesViews").then((m) => ({
    default: m.ProfileCapturesPageView,
  })),
);
const LazyProfilePostsView = lazy(() =>
  import("#@/components/profile/view/ProfilePostsView").then((m) => ({
    default: m.ProfilePostsView,
  })),
);
const LazyProfileCollectionsPage = lazy(() =>
  import("#@/components/profile/view/ProfileCollectionsPage").then((m) => ({
    default: m.ProfileCollectionsPage,
  })),
);
const LazyJournalObtainedAchievementsView = lazy(() =>
  import(
    "#@/components/journal/achievement/JournalObtainedAchievementsView"
  ).then((m) => ({ default: m.JournalObtainedAchievementsView })),
);
const LazyAchievementsScreen = lazy(() =>
  import("#@/components/achievement/feats/FeatsScreen").then((m) => ({
    default: m.FeatsScreen,
  })),
);
const LazyJournalOverviewView = lazy(() =>
  import("#@/components/journal/overview/view/JournalOverviewView").then(
    (m) => ({ default: m.JournalOverviewView }),
  ),
);
const LazyProfileStatsView = lazy(() =>
  import("#@/components/profile/view/stats/ProfileStatsView").then((m) => ({
    default: m.ProfileStatsView,
  })),
);

const ProfileUserInfoPresenter = buildPresenterComponent(
  "ProfileUserInfoWithBanner",
  (props) => <ProfileUserInfoWithBanner {...props} />,
);
const ProfileNavbarItemPresenter = buildPresenterComponent(
  "ProfileViewNavbarItem",
  (props) => <ProfileViewNavbarItem {...props} />,
);
// The presenter override still wins: the fallback is the lazy chunk.
const ProfileStatsPresenter = buildPresenterComponent(
  "ProfileStatsView",
  (props) => <LazyProfileStatsView {...props} />,
);

const PROFILE_TABS = [
  "games",
  "reviews",
  "captures",
  "posts",
  "collections",
  "achievements",
  "feats",
  "journal",
  "stats",
] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number];

const ProfileViewContent = ({ userId }: { userId: string }) => {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const router = useRouter();
  const rawTab = router.query.get("tab");
  const tab = PROFILE_TABS.find((item) => item === rawTab) ?? "main";
  const contentRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<ProfileTab | "main" | null>(null);

  useEffect(() => {
    if (pendingFocus.current !== tab || !contentRef.current) return;

    pendingFocus.current = null;
    contentRef.current.focus({ preventScroll: true });
    contentRef.current.scrollIntoView?.({ block: "start" });
  }, [tab]);
  const { data: profile } = useUserProfile(userId);
  const { isHidden, isOwner } = useIsLibraryHidden(userId, profile);
  const visibleLibraryUserId = profile && !isHidden ? userId : undefined;

  const library = useUserLibrary(visibleLibraryUserId);
  const games = useCollectionEntriesForUserId({
    userId: visibleLibraryUserId,
    limit: 1,
  });
  const achievements = useObtainedGameAchievements({
    userId,
    limit: 1,
  });
  const reviewsFeed = useProfileReviewsFeed({
    userId,
    sort: "recent",
    withContent: true,
    limit: 3,
  });
  const capturesSummary = useUserCapturesSummary(userId);
  const posts = usePostList({ profileUserId: userId });
  const postsPage = posts.data?.pages[0];
  const count = (value?: number) => value?.toLocaleString(language);
  const collections = library.data
    ? filterVisibleCollections(library.data.collections, isOwner)
    : undefined;

  const navigate = (next: ProfileTab | "main") => {
    if (tab === next) {
      contentRef.current?.focus({ preventScroll: true });
      contentRef.current?.scrollIntoView?.({ block: "start" });
      return;
    }

    pendingFocus.current = next;
    const query = new URLSearchParams(router.query);
    if (next === "main") query.delete("tab");
    else query.set("tab", next);
    const search = query.toString();
    void router.push(
      search ? `${router.pathname}?${search}` : router.pathname,
      {
        shallow: true,
        scroll: false,
        replace: true,
      },
    );
  };

  const navigation = [
    {
      tab: "games",
      label: t("profile.tabs.games"),
      count: count(games.data?.pagination.totalItems),
    },
    {
      tab: "reviews",
      label: t("profile.tabs.reviews"),
      count: count(reviewsFeed.summary?.total),
    },
    {
      tab: "captures",
      label: t("profile.tabs.captures"),
      count: count(capturesSummary.data?.totalCaptures),
    },
    {
      tab: "posts",
      label: t("profile.tabs.posts"),
      count:
        postsPage &&
        `${count(postsPage.data.length)}${postsPage.hasNextPage ? "+" : ""}`,
    },
    {
      tab: "collections",
      label: t("profile.tabs.collections"),
      count: count(collections?.length),
    },
    {
      tab: "achievements",
      label: t("profile.tabs.achievements"),
      count: count(achievements.data?.pagination.totalItems),
    },
  ] satisfies { tab: ProfileTab; label: string; count?: string }[];

  const panels = {
    games: <LazyProfileGamesListView userId={userId} />,
    reviews: (
      <LazyProfileReviewListView
        userId={userId}
        headingLevel={2}
        username={profile?.username}
      />
    ),
    // The tab already renders "Back to profile" above the panel.
    captures: (
      <LazyProfileCapturesPageView userId={userId} withBackLink={false} />
    ),
    posts: <LazyProfilePostsView userId={userId} />,
    collections: <LazyProfileCollectionsPage userId={userId} />,
    achievements: <LazyJournalObtainedAchievementsView userId={userId} />,
    feats: (
      <LazyAchievementsScreen targetUserId={userId} withUserLevel={false} />
    ),
    journal: <LazyJournalOverviewView userId={userId} />,
    stats: <ProfileStatsPresenter userId={userId} withUserLevel={false} />,
  };

  // The other panels either carry a heading of their own or need none.
  const panelHeadings: Partial<
    Record<typeof tab, { icon: typeof TitleJournalIcon; title: string }>
  > = {
    collections: {
      icon: TitleCollectionsIcon,
      title: t("profile.tabs.collections"),
    },
    achievements: {
      icon: TitleAchievementsIcon,
      title: t("profile.tabs.achievements"),
    },
    journal: { icon: TitleJournalIcon, title: t("navigation.journal") },
  };
  const panelHeading = panelHeadings[tab];

  const isLibraryPanel = ["games", "collections", "journal", "stats"].includes(
    tab,
  );

  return (
    <ProfileUserInfoPresenter
      userId={userId}
      compact={tab !== "main"}
      navigation={
        <>
          <Divider />
          <Box
            component="nav"
            aria-label={t("profile.overview.sections")}
            className="grid grid-cols-6 gap-0.5 sm:flex sm:flex-wrap sm:gap-2"
          >
            {navigation.map(({ tab: value, label, count }) => (
              <ProfileNavbarItemPresenter
                key={value}
                tab={value}
                label={label}
                count={count}
                active={tab === value}
                onClick={() => navigate(value)}
              />
            ))}
          </Box>
        </>
      }
    >
      <Box
        ref={contentRef}
        tabIndex={-1}
        className="min-w-0 scroll-mt-4 focus:outline-none"
      >
        {tab === "main" ? (
          <ProfileViewMainPage
            userId={userId}
            reviewsFeed={reviewsFeed}
            totalReviews={reviewsFeed.summary?.total ?? 0}
            onNavigate={navigate}
          />
        ) : (
          <Stack key={tab} className="min-w-0">
            <Button
              variant="subtle"
              className="self-start"
              onClick={() => navigate("main")}
              leftSection={<IconArrowLeft size={16} aria-hidden />}
            >
              {t("profile.overview.back")}
            </Button>
            {panelHeading && <PageHeading {...panelHeading} />}
            {isLibraryPanel && isHidden ? (
              <LibraryHiddenState profile={profile} />
            ) : (
              <Suspense fallback={<PageSkeleton />}>{panels[tab]}</Suspense>
            )}
          </Stack>
        )}
      </Box>
    </ProfileUserInfoPresenter>
  );
};

export { ProfileViewContent };
