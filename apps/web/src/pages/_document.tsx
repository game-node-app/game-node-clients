import { DEFAULT_THEME_ID, getThemeCatalogEntry } from "@repo/ui";
import Document, {
  Head,
  Html,
  Main,
  NextScript,
  type DocumentContext,
  type DocumentInitialProps,
} from "next/document";
import type { AppProps } from "next/app";
import React from "react";

import { getThemeInitScript } from "@/components/theme/themeInitScript";
import { readRequestThemeId } from "@/components/theme/themeStorage";
import { getDocumentScrollScript } from "@/util/documentScrollScript";

type ThemeDocumentProps = DocumentInitialProps & {
  /** Catalog id the server rendered with (`gamenode` while prerendering). */
  initialTheme: string;
};

/** Origin of a configured public URL, or `null` when unset/unparseable. */
function getOrigin(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/**
 * Origins the first render talks to (API and S3-hosted images). Deduplicated
 * because a deploy may point both variables at the same host.
 */
const PRECONNECT_ORIGINS = Array.from(
  new Set(
    [
      getOrigin(process.env.NEXT_PUBLIC_SERVER_URL),
      getOrigin(process.env.NEXT_PUBLIC_S3_BUCKET_URL),
    ].filter((origin): origin is string => origin !== null),
  ),
);

/**
 * Reads the theme cookie on the server (dynamic pages) and exposes the same
 * value to `_app` through `enhanceApp`. `_document.getInitialProps` does not
 * disable Automatic Static Optimization; `ctx.req` is simply undefined while a
 * page is prerendered, in which case the default theme is emitted and the head
 * script restores the stored one before the first paint.
 */
export default class GameNodeDocument extends Document<ThemeDocumentProps> {
  static async getInitialProps(
    ctx: DocumentContext,
  ): Promise<ThemeDocumentProps> {
    const initialTheme = readRequestThemeId(ctx.req);
    if (initialTheme !== DEFAULT_THEME_ID) {
      ctx.res?.setHeader("Cache-Control", "private, no-store");
    }
    const originalRenderPage = ctx.renderPage;

    ctx.renderPage = () =>
      originalRenderPage({
        enhanceApp: (App) => {
          const AppWithTheme = App as unknown as React.ComponentType<
            AppProps & { initialTheme?: string }
          >;

          return function AppWithInitialTheme(props: AppProps) {
            return <AppWithTheme {...props} initialTheme={initialTheme} />;
          };
        },
      });

    const initialProps = await Document.getInitialProps(ctx);
    return { ...initialProps, initialTheme };
  }

  render() {
    const { initialTheme } = this.props;
    const { colorScheme, preview } = getThemeCatalogEntry(initialTheme);
    const themeColor = preview.background;

    return (
      <Html
        data-theme={initialTheme}
        data-theme-ssr={initialTheme}
        data-mantine-color-scheme={colorScheme}
      >
        <Head>
          {/* Game art comes from IGDB; connecting early saves a round trip on the LCP image. */}
          <link
            rel="preconnect"
            href="https://images.igdb.com"
            crossOrigin="anonymous"
          />
          <link rel="dns-prefetch" href="https://images.igdb.com" />
          {PRECONNECT_ORIGINS.map((origin) => (
            <link
              key={origin}
              rel="preconnect"
              href={origin}
              crossOrigin="anonymous"
            />
          ))}
          <meta name="theme-color" content={themeColor} />
          {/*
           * Runs before the first paint on static pages: restores the stored
           * theme, records `data-theme-ssr` for hydration, updates
           * `theme-color` and sets `data-mantine-color-scheme` from the
           * theme's catalog scheme. Generated from the catalog, so no request
           * data. Mantine's `ColorSchemeScript` is intentionally absent: it
           * would reset the scheme to its default after this script.
           */}
          <script dangerouslySetInnerHTML={{ __html: getThemeInitScript() }} />
          <script
            dangerouslySetInnerHTML={{ __html: getDocumentScrollScript() }}
          />
          <link
            rel="apple-touch-icon"
            sizes="180x180"
            href="/favicon/apple-touch-icon.png"
          />
          <link
            rel="icon"
            type="image/png"
            sizes="32x32"
            href="/favicon/favicon.png"
          />
          <link
            rel="icon"
            type="image/png"
            sizes="16x16"
            href="/favicon/favicon.png"
          />
          <link rel="manifest" href="/favicon/site.webmanifest" />
        </Head>
        <body className="app-web">
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
