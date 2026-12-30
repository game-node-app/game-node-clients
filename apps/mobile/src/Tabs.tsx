import NotificationsIcon from "@/components/notifications/NotificationsIcon.tsx";
import { closeMainMenu } from "@/util/closeMainMenu";
import { MobileSidebarMenu } from "@/components/sidebar/MobileSidebarMenu.tsx";
import { markAppReady } from "@/components/general/splash/appReady";
import ExplorePage from "@/pages/explore";
import HomePage from "@/pages/home";
import LibraryPage from "@/pages/library/library";
import NotFoundPage from "@/pages/not_found";
import ProfileAddressPage from "@/pages/profile_address";
import NotificationsPage from "@/pages/notifications";
import { BLOG_ROUTES, getCommonRoutes } from "@/pages/routes/getCommonRoutes";
import GameSearchPage from "@/pages/search.tsx";
import WrappedHomePage from "@/pages/wrapped/wrapped_home";
import {
  LEGACY_WRAPPED_PATH,
  MOBILE_TABS,
  PROFILE_ADDRESS_PATH,
  WRAPPED_TAB_PATH,
} from "@/util/getTabAwareHref";
import { useTabSlideAnimation } from "@/util/useTabSlideAnimation";
import {
  IonLabel,
  IonMenu,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { cn, useAppExperience } from "@repo/ui";
import {
  IconCompass,
  IconHome,
  IconLayout2,
  IconLibrary,
} from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import {
  matchPath,
  Redirect,
  Route,
  useHistory,
  useLocation,
} from "react-router-dom";
import AuthPage from "./pages/auth";
import OnboardingPage from "./pages/onboarding";
import { FreezeWhenInactive } from "@/pages/routes/FreezeWhenInactive";
import {
  TabBarVisibilityProvider,
  useTabBarHidden,
} from "@/components/general/TabBarVisibilityContext";

/**
 * Ionic closes the menu on `touchend` (its swipe gesture), but the browser dispatches the click a
 * moment later. The dimming layer outlives the close by this long so that click lands on it and
 * not on whatever page content is underneath.
 */
const DIM_LINGER_MS = 400;
const BLOG_TAB_PATHS = Object.values(BLOG_ROUTES).map(
  (route) => `/:tab(${MOBILE_TABS.join("|")})${route}`,
);

/** Scrolls the visible page of the tab outlet back to the top on a tab re-tap. */
function scrollActiveOutletToTop(outlet: unknown) {
  if (!(outlet instanceof HTMLElement)) return;
  const pages = Array.from(outlet.children).filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement &&
      !element.classList.contains("ion-page-hidden") &&
      !element.classList.contains("ion-page-invisible"),
  );
  const page = pages[pages.length - 1];
  const content = page?.querySelector("ion-content") as
    | (HTMLElement & {
        scrollToTop?: (duration?: number) => Promise<void> | void;
        scrollToPoint?: (x: number, y: number, duration: number) => Promise<void> | void;
      })
    | null
    | undefined;
  if (!content) return;
  if (typeof content.scrollToTop === "function") {
    void content.scrollToTop(300);
  } else if (typeof content.scrollToPoint === "function") {
    void content.scrollToPoint(0, 0, 300);
  }
}

const TabsContent = () => {
  const { t } = useTranslation();
  // Xbox theme: the web console's labelled tab bar.
  const isConsole = useAppExperience() === "console";
  const [dimmed, setDimmed] = useState(false);
  const [closing, setClosing] = useState(false);
  const hideTimer = useRef<number>(undefined);
  const location = useLocation();
  const history = useHistory();
  const {
    outletRef,
    onIonTabsWillChange: onTabSlideWillChange,
  } = useTabSlideAnimation(location.pathname);
  const clearExploreSearchRef = useRef(false);

  const onIonTabsWillChange = (event: CustomEvent<{ tab: string }>) => {
    if (event.detail.tab === "explore") {
      clearExploreSearchRef.current = true;
    }
    onTabSlideWillChange(event);
  };

  // Ionic can restore the last URL of a tab, including `?postId=`. Entering
  // Explore from another tab must show the feed again, not stay pinned to the
  // shared post forever.
  useEffect(() => {
    if (!clearExploreSearchRef.current) return;
    if (location.pathname !== "/explore") {
      if (!location.pathname.startsWith("/explore/")) {
        clearExploreSearchRef.current = false;
      }
      return;
    }
    clearExploreSearchRef.current = false;
    if (location.search) {
      history.replace({
        pathname: "/explore",
        hash: location.hash,
      });
    }
  }, [history, location.hash, location.pathname, location.search]);

  const handleTabClick = (event: CustomEvent<{ tab: string }>) => {
    const { tab } = event.detail;
    if (tab === "explore") {
      clearExploreSearchRef.current = true;
    }
    const isActiveTab =
      location.pathname === `/${tab}` ||
      location.pathname.startsWith(`/${tab}/`);
    if (!isActiveTab) return;
    if (tab === "explore" && location.search) {
      history.replace({ pathname: "/explore", hash: location.hash });
    }
    scrollActiveOutletToTop(outletRef.current);
  };
  const isTabBarHiddenByPage = useTabBarHidden();
  const isBlogRoute = Boolean(
    matchPath(location.pathname, { path: BLOG_TAB_PATHS, exact: true }),
  );
  const hideTabBar = isBlogRoute || isTabBarHiddenByPage;

  // The first route has rendered: the entry splash can reveal the app.
  useEffect(() => {
    markAppReady();
  }, []);

  // Any navigation (a menu item, a deep link, back) closes the side menu. Relying only on the
  // item's onClick is fragile: the close can be dropped while the route transition starts.
  useEffect(() => {
    closeMainMenu().catch(console.error);
  }, [location.pathname]);

  return (
    <>
      {/*
        The menu pushes the whole app (pages and tab bar) to the right, like Spotify's. It has to be a
        sibling of the pushed element: `contentId` points at the wrapper around IonTabs below, not at its
        router outlet, otherwise the tab bar would stay put on top of the open menu.
      */}
      <IonMenu
        menuId={"main-menu"}
        contentId="main-content"
        type="push"
        onIonWillOpen={() => {
          window.clearTimeout(hideTimer.current);
          setClosing(false);
          setDimmed(true);
        }}
        // the shade fades with the close animation; the layer itself stays a bit longer (below)
        onIonWillClose={() => setClosing(true)}
        onIonDidClose={() => {
          hideTimer.current = window.setTimeout(
            () => setDimmed(false),
            DIM_LINGER_MS,
          );
        }}
      >
        <MobileSidebarMenu />
      </IonMenu>
      <div id="main-content" className="ion-page">
        {dimmed && (
          <div
            aria-hidden
            className={
              closing ? "gn-menu-dim gn-menu-dim--closing" : "gn-menu-dim"
            }
            onClick={() => {
              closeMainMenu().catch(console.error);
            }}
          />
        )}
        <IonTabs
          className={cn(
            hideTabBar && "gn-hide-tabbar",
            isConsole && !hideTabBar && "gn-console-tabs",
          )}
          onIonTabsWillChange={onIonTabsWillChange}
        >
          <IonRouterOutlet id="main-outlet" ref={outletRef}>
            <Redirect exact from="/" to="/home" />
            {/*
          Profile address (`gamenode.app/<slug>`). The outlet keeps the LAST
          matching child, so being first lets every screen below win. It needs
          its own path: Ionic reuses a pathless view for the next route and
          drops that route's params.
        */}
            <Route
              exact
              path={PROFILE_ADDRESS_PATH}
              render={({ match }) => (
                <ProfileAddressPage slug={match.params.slug!} />
              )}
            />
            <Route
              exact
              path={"/m/auth"}
              render={() => (
                <FreezeWhenInactive>
                  <AuthPage />
                </FreezeWhenInactive>
              )}
            />
            {/* ---- LIBRARY ROUTES ---- */}
            <Route
              exact
              path={"/library"}
              render={() => (
                <FreezeWhenInactive>
                  <LibraryPage />
                </FreezeWhenInactive>
              )}
            />
            {getCommonRoutes("/library")}

            {/* ---- EXPLORE ROUTES ---- */}
            <Route
              exact
              path={"/explore"}
              render={() => (
                <FreezeWhenInactive>
                  <ExplorePage />
                </FreezeWhenInactive>
              )}
            />
            <Route
              exact
              path={`/explore/search`}
              render={() => (
                <FreezeWhenInactive>
                  <GameSearchPage />
                </FreezeWhenInactive>
              )}
            />
            {getCommonRoutes("/explore")}

            {/* ---- HOME ROUTES ---- */}
            <Route
              exact
              path={"/home"}
              render={() => (
                <FreezeWhenInactive>
                  <HomePage />
                </FreezeWhenInactive>
              )}
            />
            <Route
              exact
              path={`/home/search`}
              render={() => (
                <FreezeWhenInactive>
                  <GameSearchPage />
                </FreezeWhenInactive>
              )}
            />
            {getCommonRoutes("/home")}

            <Route
              exact
              path="/notifications"
              render={() => (
                <FreezeWhenInactive>
                  <NotificationsPage />
                </FreezeWhenInactive>
              )}
            />
            {getCommonRoutes("/notifications")}

            {/* ---- ONBOARDING (full screen, tab bar hidden by the page) ---- */}
            <Route
              exact
              path={"/wizard/init"}
              render={() => (
                <FreezeWhenInactive>
                  <OnboardingPage />
                </FreezeWhenInactive>
              )}
            />
            {/* ---- WRAPPED ROUTES ---- */}
            <Route
              exact
              path={WRAPPED_TAB_PATH}
              render={() => (
                <FreezeWhenInactive>
                  <WrappedHomePage />
                </FreezeWhenInactive>
              )}
            />
            {getCommonRoutes(WRAPPED_TAB_PATH)}
            <Route
              exact
              path={LEGACY_WRAPPED_PATH}
              render={({ location: { search, hash } }) => (
                <Redirect to={{ pathname: WRAPPED_TAB_PATH, search, hash }} />
              )}
            />

            {/*
          Catch-all. IonRouterOutlet keeps the LAST matching child and only
          falls back to pathless children when nothing else matched, so this
          must stay the final child.
        */}
            <Route render={() => <NotFoundPage />} />
          </IonRouterOutlet>
          <IonTabBar
            slot="bottom"
            className={isConsole ? "gn-console-tabbar" : undefined}
            inert={hideTabBar}
            aria-hidden={hideTabBar ? "true" : undefined}
          >
            <IonTabButton
              tab="library"
              href="/library"
              aria-label={t("navigation.library")}
              onClick={handleTabClick}
            >
              <IconLibrary />
              {isConsole && <IonLabel>{t("navigation.library")}</IonLabel>}
            </IonTabButton>
            <IonTabButton
              tab="explore"
              href="/explore"
              aria-label={t("navigation.explore")}
              onClick={handleTabClick}
            >
              <IconCompass />
              {isConsole && <IonLabel>{t("navigation.explore")}</IonLabel>}
            </IonTabButton>
            <IonTabButton
              tab="home"
              href="/home"
              aria-label={t("navigation.home")}
              onClick={handleTabClick}
            >
              <IconHome />
              {isConsole && <IonLabel>{t("navigation.home")}</IonLabel>}
            </IonTabButton>
            <IonTabButton
              tab="notifications"
              href="/notifications"
              onClick={handleTabClick}
            >
              <NotificationsIcon />
              {isConsole && <IonLabel>{t("notifications.title")}</IonLabel>}
            </IonTabButton>
            <IonTabButton
              tab="wrapped"
              href={WRAPPED_TAB_PATH}
              aria-label={t("mobile.wrapped.title")}
              onClick={handleTabClick}
            >
              <IconLayout2 />
              {isConsole && <IonLabel>{t("mobile.wrapped.title")}</IonLabel>}
            </IonTabButton>
          </IonTabBar>
        </IonTabs>
      </div>
    </>
  );
};

/**
 * Pages that replace the tab bar (importer bars, library selection) publish
 * that through `useHideTabBar`, which needs the provider above them.
 */
const Tabs = () => (
  <TabBarVisibilityProvider>
    <TabsContent />
  </TabBarVisibilityProvider>
);

export default Tabs;
