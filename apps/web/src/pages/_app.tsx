import { MantineProvider, mergeMantineTheme } from "@mantine/core";

import { RouterTransition } from "@/components/general/RouterTransition";
import GlobalAppShell from "@/components/general/shell/GlobalAppShell";
import { PostHogProvider, protectOAuthPage } from "@repo/analytics";
import {
  HydrationBoundary,
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import LocalizedFormat from "dayjs/plugin/localizedFormat";
import RelativeTime from "dayjs/plugin/relativeTime";
import type { AppProps } from "next/app";
import dynamic from "next/dynamic";
import Head from "next/head";
import { useState } from "react";

/**
 * Should always be imported BEFORE tailwind.
 */
import "@mantine/carousel/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/nprogress/styles.css";
import "@mantine/spotlight/styles.css";
import "@mantine/tiptap/styles.css";

/**
 * Theme tokens for every Mantine, Ionic and Tailwind variable. Must come after
 * Mantine and before the app globals so `:root[data-theme]` wins.
 */
import "@repo/ui/themes.css";

/**
 * Includes tailwind styles
 */
import "@/components/globals.css";

/*
 * YARL
 */
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "yet-another-react-lightbox/styles.css";

import { useNextRouterWrapper } from "@/components/general/hooks/useNextRouterWrapper";
import { useOpenSpotlight } from "@/components/general/hooks/useOpenSpotlight";
import { LinkWrapper } from "@/components/general/LinkWrapper";
import NotificationsManager from "@/components/general/NotificationsManager";
import { OpenGraph } from "@/components/general/OpenGraph";
import { preloadStoredTheme } from "@/components/theme/preloadStoredTheme";
import { ThemePackStyles } from "@/components/theme/ThemePackStyles";
import { webThemeStorage } from "@/components/theme/themeStorage";
import { WebThemeRuntime } from "@/components/theme/WebThemeRuntime";
import type { DehydrationResult } from "@/util/types/hydration";
import { I18nProvider, type SupportedLanguage } from "@repo/locales";
import {
  SupporterThemeProvider,
  createThemeColorSchemeManager,
  DEFAULT_MANTINE_THEME,
  ErrorBoundaryFallback,
  getAuthClientOptions,
  handleAuthError,
  QUERY_STALE_TIME,
  retryTransientErrors,
  setProjectContext,
  setupAuthClient,
  ThemeColorSchemeSync,
  ThemeOverlayHost,
  UIProvider,
} from "@repo/ui";
import { setupWrapper } from "@repo/wrapper";
import { Roboto } from "next/font/google";
import { useCallback, useEffect } from "react";
import { ErrorBoundary } from "react-error-boundary";

// TypeScript's DOM library does not declare the Cookie Store API yet.
declare const cookieStore: {
  set(options: { name: string; value: string }): Promise<void>;
};

function getLocaleFromPath(
  asPath: string,
  defaultLocale?: string,
): SupportedLanguage | undefined {
  const pathname = asPath.split("?")[0];
  const firstSegment = pathname.split("/").filter(Boolean)[0];

  if (firstSegment === "pt-BR" || firstSegment === "en") {
    return firstSegment;
  }

  return defaultLocale as SupportedLanguage | undefined;
}

const roboto = Roboto({
  subsets: ["latin"],
  variable: "--font-roboto",
  style: ["normal", "italic"],
  weight: ["300", "400", "500", "600", "700"],
});

/**
 * Non-default theme fonts (Inter for Xbox, Zen Kaku Gothic New and Share Tech
 * Mono for Ruins) live in `ThemePackStyles` chunks: the default experience must
 * not download their `@font-face` CSS.
 */

/**
 * Mobile-only "open in app" drawer. It only mounts after hydration (`ssr:
 * false`), so it stays out of the app entry chunk and off the critical path.
 */
const OpenInAppDialog = dynamic(
  () => import("@/components/general/OpenInAppDialog"),
  { ssr: false },
);

/**
 * Session recording waits for `load` + an idle slice (or 2.5 s, whichever comes
 * first). Its first full-page snapshot is long main-thread work that otherwise
 * competes with hydration and LCP. Client-only: on the server it stays
 * `undefined`, which is the provider's default.
 */
function createSessionRecordingDeferral(): Promise<void> {
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const whenIdle = () => {
      if (typeof requestIdleCallback === "function") {
        requestIdleCallback(finish, { timeout: 5000 });
      } else {
        setTimeout(finish, 1000);
      }
    };

    setTimeout(finish, 2500);

    if (document.readyState === "complete") {
      whenIdle();
    } else {
      window.addEventListener("load", whenIdle, { once: true });
    }
  });
}

/**
 * Mantine's color scheme follows the active theme (`ThemeColorSchemeSync`);
 * the manager never persists it.
 */
const colorSchemeManager = createThemeColorSchemeManager();

/**
 * dayjs setup
 */
dayjs.extend(RelativeTime);
dayjs.extend(LocalizedFormat);

setProjectContext({
  client: "web",
  s3BucketUrl: process.env.NEXT_PUBLIC_S3_BUCKET_URL!,
  serverUrl: process.env.NEXT_PUBLIC_SERVER_URL!,
  searchUrl: process.env.NEXT_PUBLIC_SEARCH_URL!,
  // `next dev` only; production builds inline "production" here and drop it
  debugUserId:
    process.env.NODE_ENV === "development"
      ? process.env.NEXT_PUBLIC_DEBUG_USER_ID || undefined
      : undefined,
});
setupAuthClient(getAuthClientOptions(process.env.NEXT_PUBLIC_SERVER_URL!));
setupWrapper({
  searchBaseURL: process.env.NEXT_PUBLIC_SEARCH_URL!,
  serverBaseURL: process.env.NEXT_PUBLIC_SERVER_URL!,
});
preloadStoredTheme();

/**
 * Development-only contrast monitor (axe `color-contrast` + "dark blocks in a
 * light theme"); on by default under a theme whose color scheme differs from
 * GameNode's. The `NODE_ENV` guard is inlined at build time, so the import (and
 * `axe-core`) is dropped from production bundles. See AGENTS.md, "UI colors".
 */
const ContrastMonitor =
  process.env.NODE_ENV !== "production"
    ? dynamic(
        () =>
          import("@repo/ui/theme/dev/contrast-monitor").then(
            (module) => module.ContrastMonitor,
          ),
        { ssr: false },
      )
    : null;

type WebAppProps = AppProps<DehydrationResult> & {
  /** Server-rendered theme from `_document`; absent on static/client renders. */
  initialTheme?: string;
};

export default function WebApp({
  Component,
  pageProps,
  router,
  initialTheme,
}: WebAppProps) {
  useEffect(() => {
    router.events.on("routeChangeStart", protectOAuthPage);
    router.events.on("routeChangeComplete", protectOAuthPage);
    router.events.on("routeChangeError", restorePrivacy);
    function restorePrivacy() {
      protectOAuthPage(window.location.href);
    }
    return () => {
      router.events.off("routeChangeStart", protectOAuthPage);
      router.events.off("routeChangeComplete", protectOAuthPage);
      router.events.off("routeChangeError", restorePrivacy);
    };
  }, [router.events]);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: handleAuthError }),
        mutationCache: new MutationCache({ onError: handleAuthError }),
        defaultOptions: {
          queries: {
            /*
              Stale-while-revalidate (see `QUERY_STALE_TIME`); it also keeps
              SSR-hydrated data from refetching right after hydration.
             */
            staleTime: QUERY_STALE_TIME,
            refetchOnMount: true,
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
            refetchInterval: false,
            refetchIntervalInBackground: false,
            retry: retryTransientErrors(2),
          },
        },
      }),
  );

  const [sessionRecordingDeferral] = useState<Promise<unknown> | undefined>(
    () =>
      typeof window === "undefined"
        ? undefined
        : createSessionRecordingDeferral(),
  );

  /**
   * The page fade-in runs only after a client-side navigation. Applying it to
   * the first SSR paint started every page at `opacity: 0` for 300 ms, which
   * delayed LCP on every load.
   *
   * `animateRoute` turns on at `routeChangeStart`, but the class is only
   * applied to pages other than the one first rendered: adding an animation to
   * an already mounted page would restart it and flash the page that is still
   * on screen while the next route loads.
   */
  const [animateRoute, setAnimateRoute] = useState(false);
  useEffect(() => {
    const onRouteChangeStart = () => setAnimateRoute(true);
    router.events.on("routeChangeStart", onRouteChangeStart);
    return () => {
      router.events.off("routeChangeStart", onRouteChangeStart);
    };
  }, [router.events]);
  const [initialPagePath] = useState(() => router.asPath.split(/[?#]/)[0]);
  const pagePath = router.asPath.split(/[?#]/)[0];
  const animatePage = animateRoute && pagePath !== initialPagePath;

  const locale =
    (router.locale as SupportedLanguage | undefined) ||
    getLocaleFromPath(router.asPath, router.defaultLocale);

  const handleLanguageChange = useCallback(
    (lang: SupportedLanguage) => {
      if (router.locale === lang) return;

      void router.push(
        {
          pathname: router.pathname,
          query: router.query,
        },
        undefined,
        {
          locale: lang,
          scroll: false,
        },
      );

      void cookieStore.set({
        name: "NEXT_LOCALE",
        value: lang,
      });
    },
    [router],
  );

  useEffect(() => {
    if (!locale || router.locale === locale) return;

    void router.replace(
      {
        pathname: router.pathname,
        query: router.query,
      },
      undefined,
      {
        locale,
        scroll: false,
      },
    );
  }, [locale, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <PostHogProvider
        appName={"web"}
        posthogKey={process.env.NEXT_PUBLIC_POSTHOG_KEY!}
        posthogHost={process.env.NEXT_PUBLIC_POSTHOG_HOST!}
        deferSessionRecordingUntil={sessionRecordingDeferral}
      >
        <I18nProvider language={locale} onLanguageChange={handleLanguageChange}>
          <MantineProvider
            theme={mergeMantineTheme(DEFAULT_MANTINE_THEME, {
              fontFamily: roboto.style.fontFamily,
            })}
            defaultColorScheme="dark"
            colorSchemeManager={colorSchemeManager}
          >
            <UIProvider
              presenters={{
                Link: LinkWrapper,
              }}
              hooks={{
                useRouter: useNextRouterWrapper,
                useOpenGameSearch: useOpenSpotlight,
                authPath: "/auth",
                themeStorage: webThemeStorage,
              }}
            >
              <SupporterThemeProvider initialTheme={initialTheme}>
                <ThemeColorSchemeSync />
                <WebThemeRuntime />
                <ThemeOverlayHost />
                <ThemePackStyles />
                {ContrastMonitor ? <ContrastMonitor /> : null}
                <Head>
                  <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1"
                  />
                  {/* Staging and PR previews must never compete with production in search. */}
                  {process.env.NEXT_PUBLIC_NOINDEX === "true" && (
                    <meta name="robots" content="noindex, nofollow" />
                  )}
                  {/*
                   * Font variables must be on `:root` (the element where the
                   * generated `--gn-font` resolves); a wrapper div would not
                   * reach it. GameNode points at the self-hosted Roboto family
                   * from `globals.css`; Xbox and Ruins add their own families
                   * from `ThemePackStyles`, so a non-default theme is the only
                   * one that downloads them.
                   */}
                  <style
                    dangerouslySetInnerHTML={{
                      __html: `:root{--gn-font-roboto:${roboto.style.fontFamily}}`,
                    }}
                  />
                </Head>
                {/* Default title and link-preview tags; pages override them. */}
                <OpenGraph title="GameNode" links={false} />
                <NotificationsManager />
                <OpenInAppDialog />
                <HydrationBoundary state={pageProps.dehydratedState}>
                  <GlobalAppShell>
                    <RouterTransition />
                    <ErrorBoundary
                      fallbackRender={({ error }) => (
                        <ErrorBoundaryFallback error={error as Error} />
                      )}
                    >
                      {/* keyed by pathname so each page fades in, but query changes (search) don't replay it.
                          Only after a client-side navigation: the first paint must not fade. */}
                      <div
                        key={pagePath}
                        className={
                          animatePage
                            ? "motion-safe:animate-gn-fade-in"
                            : undefined
                        }
                      >
                        <Component {...pageProps} />
                      </div>
                    </ErrorBoundary>
                  </GlobalAppShell>
                </HydrationBoundary>
              </SupporterThemeProvider>
            </UIProvider>
          </MantineProvider>
        </I18nProvider>
      </PostHogProvider>
    </QueryClientProvider>
  );
}
