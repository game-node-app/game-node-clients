import { Browser } from "@capacitor/browser";
import { Share } from "@capacitor/share";
import {
  UIHookRegistry,
  UIPresenterRegistry,
  MobileGameInfoTitleFigure,
  MobileDetailsBox,
  MobileTrendingReviewCard,
  MobileCollectionThumbnailCard,
  MobileGameAchievementListItem,
  MobileUserLevelHeader,
  MobileJournalAchievementsGameGroup,
  MobileProfileStatsView,
  MobileBlogArticleLanguageLink,
  MobileMcpGuideScreen,
  MobilePostsFeedLayout,
  MobilePostsListItem,
  MobileJournalMonthHeader,
  MobileJournalYearHeader,
  MobileJournalOverviewItem,
  MobileProfileReviewListItem,
} from "@repo/ui";
import { shareGeneratedFile } from "@/util/shareGeneratedFile";
import { saveGeneratedFile } from "@/util/saveGeneratedFile";
import { MobileImporterScreen } from "@/components/importer/mobile/MobileImporterScreen";
import { LinkWrapper } from "@/components/general/LinkWrapper";
import { useIonRouterWrapper } from "@/components/general/hooks/useIonRouterWrapper";
import { IonModalWrapper } from "@/components/general/IonModalWrapper";
import { useIonScrollPosition } from "@/components/general/hooks/useIonScrollPosition";
import { useIonViewActive } from "@/components/general/hooks/useIonViewActive";
import { useOpenGameSearch } from "@/components/general/hooks/useOpenGameSearch";
import { useEntrySplashDone } from "@/components/general/splash/useEntrySplashDone";
import { MobileExplorePeriodSelect } from "@/components/explore/MobileExplorePeriodSelect";
import { MobileProfileReviewListEmpty } from "@/components/review/list/MobileProfileReviewListEmpty";

export const UI_PRESENTER_REGISTRY: Partial<UIPresenterRegistry> = {
  GameInfoTitleFigure: MobileGameInfoTitleFigure,
  DetailsBox: MobileDetailsBox,
  ExplorePeriodSelect: MobileExplorePeriodSelect,
  TrendingReviewCard: MobileTrendingReviewCard,
  CollectionThumbnailCard: MobileCollectionThumbnailCard,
  GameAchievementsListItem: MobileGameAchievementListItem,
  BlogArticleLanguageLink: MobileBlogArticleLanguageLink,
  McpGuideScreen: MobileMcpGuideScreen,
  PostsFeedLayout: MobilePostsFeedLayout,
  UserLevelHeader: MobileUserLevelHeader,
  JournalAchievementsGameGroup: MobileJournalAchievementsGameGroup,
  JournalOverviewItem: MobileJournalOverviewItem,
  JournalMonthHeader: MobileJournalMonthHeader,
  JournalYearHeader: MobileJournalYearHeader,
  ImporterScreen: MobileImporterScreen,
  ProfileReviewListItem: MobileProfileReviewListItem,
  ProfileReviewListEmpty: MobileProfileReviewListEmpty,
  Link: LinkWrapper,
  Modal: IonModalWrapper,
};

// These are complete mobile screens that a theme can replace. The platform
// presenters above supply primitives and adaptations used inside theme screens.
export const THEME_FALLBACK_PRESENTERS: Partial<UIPresenterRegistry> = {
  PostsListItem: MobilePostsListItem,
  ProfileStatsView: MobileProfileStatsView,
};

export const UI_HOOK_REGISTRY: UIHookRegistry = {
  useRouter: useIonRouterWrapper,
  authPath: "/m/auth",
  supporterSettingsHref: "/preferences/supporter",
  useScrollPosition: useIonScrollPosition,
  useIsViewActive: useIonViewActive,
  useOpenGameSearch,
  useEntrySplashDone,
  shareText: async (text) => {
    try {
      await Share.share({ text });
      return true;
    } catch (error) {
      // the plugin rejects when the share sheet is dismissed
      if (/cancel/i.test((error as Error).message ?? "")) return false;
      throw error;
    }
  },
  shareFile: shareGeneratedFile,
  saveFile: saveGeneratedFile,
  openExternalUrl: async (url) => {
    await Browser.open({ url });
  },
};
