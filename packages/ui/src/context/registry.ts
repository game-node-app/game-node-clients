import React from "react";
import type { SupportedLanguage } from "@repo/locales";
import {
  ActivityItemProps,
  ActivityDiaryCardProps,
  CollectionThumbnailCardProps,
  DetailsBoxProps,
  GameInfoActionsProps,
  GameInfoTitleFigureProps,
  JournalMonthHeaderProps,
  JournalOverviewEmptyProps,
  JournalOverviewItemProps,
  JournalYearHeaderProps,
  ProfileReviewListEmptyProps,
  ProfileReviewListItemProps,
  ReviewCardProps,
  McpGuideScreenProps,
  JournalAchievementsGameGroupViewProps,
  UserAvatarWithLevelInfoProps,
  ImporterScreenProps,
  CompanyAboutCardProps,
  CompanyHeroActionsProps,
} from "#@/components";
import {
  LinkComponentProps,
  ModalComponentProps,
  RouterHookProps,
} from "#@/util";
import type { HeadingIconProps } from "#@/components/general/HeadingIcon";
import { UseScrollPositionReturn } from "#@/components/general/hooks/useScrollPosition";
import type { ExploreTrendingGamesProps } from "#@/components/explore/ExploreTrendingGames";
import type { ExplorePeriodSelectProps } from "#@/components/explore/view/ExplorePeriodSelect";
import type { GameInfoViewProps } from "#@/components/game/info/GameInfoView";
import type { HomeViewProps } from "#@/components/home/HomeView";
import type { ReleaseStrip } from "#@/components/home/ReleaseStrip";
import type { NotificationsPanelProps } from "#@/components/notifications/view/NotificationsPanel";
import type { ProfileStatsViewProps } from "#@/components/profile/view/stats/ProfileStatsView";
import type { ProfileStatsSimpleOverviewProps } from "#@/components/profile/view/ProfileStatsSimpleOverview";
import type { ProfileViewMainLayoutProps } from "#@/components/profile/view/pages/ProfileViewMainLayout";
import type { ProfileUserInfoWithBannerProps } from "#@/components/profile/view/ProfileUserInfoWithBanner";
import type { ProfileViewNavbarItemProps } from "#@/components/profile/view/navbar/ProfileViewNavbarItem";
import type { ThemeStorage } from "#@/theme/runtime";

export type HomeReleasesPart = "upcoming" | "week" | "recent";

/**
 * The registry of components that can be replaced at runtime
 * by the apps consuming this library.
 */
export type UIPresenterRegistry = {
  DetailsBox: React.ComponentType<DetailsBoxProps>;
  ActivityItem: React.ComponentType<ActivityItemProps>;
  ActivityDiaryCard: React.ComponentType<ActivityDiaryCardProps>;
  GameInfoTitleFigure: React.ComponentType<GameInfoTitleFigureProps>;
  GameInfoActions: React.ComponentType<GameInfoActionsProps>;
  TrendingReviewCard: React.ComponentType<ReviewCardProps>;
  CollectionThumbnailCard: React.ComponentType<CollectionThumbnailCardProps>;
  /**
   * Themeable screens. The defaults are today's components; an experience or
   * theme screen pack loaded by `AppThemeProvider` can replace any of them.
   * App platform presenters win over packs (Ionic modals/links keep working).
   */
  GameInfoView: React.ComponentType<GameInfoViewProps>;
  /** Company page "Sobre" block; the mobile app opens it as a sheet. */
  CompanyAbout: React.ComponentType<CompanyAboutCardProps>;
  /** Company/franchise share actions; the mobile app opens an action sheet. */
  CompanyHeroActions: React.ComponentType<CompanyHeroActionsProps>;
  ProfileUserInfoWithBanner: React.ComponentType<ProfileUserInfoWithBannerProps>;
  ProfileViewNavbarItem: React.ComponentType<ProfileViewNavbarItemProps>;
  ProfileViewMainLayout: React.ComponentType<ProfileViewMainLayoutProps>;
  ProfileStatsSimpleOverview: React.ComponentType<ProfileStatsSimpleOverviewProps>;
  ProfileStatsView: React.ComponentType<ProfileStatsViewProps>;
  RecentBlogPostsCarousel: React.ComponentType;
  HomeView: React.ComponentType<HomeViewProps>;
  /** `part` asks for one of the sections, so a home can space them apart. */
  HomeReleases: React.ComponentType<
    React.ComponentProps<typeof ReleaseStrip> & { part?: HomeReleasesPart }
  >;
  ExploreTrendingGames: React.ComponentType<ExploreTrendingGamesProps>;
  ExplorePeriodSelect: React.ComponentType<ExplorePeriodSelectProps>;
  NotificationsPanel: React.ComponentType<NotificationsPanelProps>;
  JournalOverviewItem: React.ComponentType<JournalOverviewItemProps>;
  JournalMonthHeader: React.ComponentType<JournalMonthHeaderProps>;
  JournalYearHeader: React.ComponentType<JournalYearHeaderProps>;
  JournalOverviewEmpty: React.ComponentType<JournalOverviewEmptyProps>;
  ProfileReviewListItem: React.ComponentType<ProfileReviewListItemProps>;
  ProfileReviewListEmpty: React.ComponentType<ProfileReviewListEmptyProps>;
  McpGuideScreen: React.ComponentType<McpGuideScreenProps>;
  HeadingIcon: React.ComponentType<HeadingIconProps>;
  BlogArticleLanguageLink: React.ComponentType<{
    href: string;
    locale: SupportedLanguage;
    render: (
      props: { lang: SupportedLanguage } & (
        | { component: "a"; href: string; hrefLang: SupportedLanguage }
        | { component: "button"; type: "button"; onClick: () => void }
      ),
    ) => React.ReactElement;
  }>;
  UserLevelHeader: React.ComponentType<UserAvatarWithLevelInfoProps>;
  JournalAchievementsGameGroup: React.ComponentType<JournalAchievementsGameGroupViewProps>;
  ImporterScreen: React.ComponentType<ImporterScreenProps>;
  Link: React.ComponentType<LinkComponentProps>;
  Modal: React.ComponentType<ModalComponentProps>;
};

/**
 * What a caller wants to share: a locally generated file plus the copy that
 * goes with it. Apps only decide *how* to open the share sheet.
 */
export type ShareFilePayload = {
  file: File;
  /** Subject/title of the share. */
  title: string;
  /** Body text, usually including the page URL. */
  text: string;
  /** Canonical URL of the page the file belongs to. */
  url: string;
};

/**
 * The hook regitry should only be used when a hook cannot be consumed directly by the @repo/ui package.
 * Example: useRouter, which would be a framework-specific hook, could cause issues if used in the shared package.
 */
export type UIHookRegistry = {
  useRouter: () => RouterHookProps;
  useScrollPosition?: () => UseScrollPositionReturn;
  /** Whether a cached page is active. Defaults to true. */
  useIsViewActive?: () => boolean;
  /**
   * Returns a function that opens the app's game search (the command palette on web, the search
   * page on mobile). When an app doesn't register it, calls to action that lead to the search
   * are not rendered.
   */
  useOpenGameSearch?: () => () => void;
  /**
   * Whether the app's own launch splash (native mobile) is gone, so overlays that run on launch, like
   * the Ruins boot sequence, can start after it. Defaults to `true` (web and admin have no such splash).
   */
  useEntrySplashDone?: () => boolean;
  /** Route of the sign-in screen. Defaults to `/auth`. */
  authPath?: string;
  /** Route of the settings Supporter surface. Defaults to `/home?settings=premium`. */
  supporterSettingsHref?: string;
  /**
   * Whether game reads opt in to the viewer's custom covers. Defaults to `true`;
   * apps that must always show default covers (admin) set it to `false`.
   */
  personalizeGameCovers?: boolean;
  /**
   * Opens the native share sheet for a text. Resolves to `false` when the user
   * dismissed it and rejects when sharing isn't available, so callers can fall back.
   * Defaults to the Web Share API.
   */
  shareText?: (text: string) => Promise<boolean>;
  /**
   * Opens the native share sheet for a locally generated file (e.g. a game card
   * image). Resolves to `false` when the user dismissed it and rejects when
   * sharing isn't available, so callers can fall back.
   * Defaults to the Web Share API.
   */
  shareFile?: (payload: ShareFilePayload) => Promise<boolean>;
  /**
   * Saves a locally generated file (e.g. a game card image) on the device.
   * Resolves to `true` when the app stored it somewhere the browser would not
   * announce (the callers then confirm it), and `false` when it was handed to
   * the browser's own download. Defaults to an `<a download>` click.
   */
  saveFile?: (file: File) => Promise<boolean>;
  /**
   * Opens an external URL such as a Stripe Checkout or Customer Portal session.
   * Defaults to `window.location.assign`; native apps can override it with an
   * in-app browser (`Browser.open` on mobile).
   */
  openExternalUrl?: (url: string) => Promise<void> | void;
  /**
   * Per-device theme persistence (cookie/localStorage on web, Capacitor
   * Preferences on mobile). Apps without one (admin) keep the default theme.
   */
  themeStorage?: ThemeStorage;
};
