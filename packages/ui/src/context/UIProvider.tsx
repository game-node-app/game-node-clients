import React, { createContext, useContext } from "react";
import {
  ShareFilePayload,
  UIHookRegistry,
  UIPresenterRegistry,
} from "#@/context/registry.ts";
import { downloadFile } from "#@/util/downloadFile";

interface UIProviderContext {
  presenters: Partial<UIPresenterRegistry>;
  /** Presenters used instead of `presenters` while the viewport is below `md` (web only). */
  mobilePresenters: Partial<UIPresenterRegistry>;
  hooks: UIHookRegistry;
}

const DEFAULT_CONTEXT_VALUE: UIProviderContext = {
  presenters: {},
  mobilePresenters: {},
  hooks: {
    useRouter: () => {
      return {
        back: () => {},
        pathname: "",
        push: async () => {},
        query: new URLSearchParams(),
      };
    },
  },
};

const PresenterContext = createContext<UIProviderContext>(
  DEFAULT_CONTEXT_VALUE,
);

export const UIProvider = ({
  presenters,
  mobilePresenters,
  hooks,
  children,
}: {
  presenters?: Partial<UIPresenterRegistry>;
  mobilePresenters?: Partial<UIPresenterRegistry>;
  hooks: UIHookRegistry;
  children: React.ReactNode;
}) => {
  const value = React.useMemo(
    () =>
      Object.freeze({
        presenters: presenters ?? DEFAULT_CONTEXT_VALUE.presenters,
        mobilePresenters:
          mobilePresenters ?? DEFAULT_CONTEXT_VALUE.mobilePresenters,
        hooks: hooks ?? DEFAULT_CONTEXT_VALUE.hooks,
      }),
    [presenters, mobilePresenters, hooks],
  );

  return (
    <PresenterContext.Provider value={value}>
      {children}
    </PresenterContext.Provider>
  );
};

export function usePresenters() {
  return useContext(PresenterContext).presenters;
}

export function useHooks() {
  return useContext(PresenterContext).hooks;
}

// `md` (62em): the breakpoint where the web shell switches to the mobile-app layout.
const MOBILE_VIEWPORT_QUERY = "(max-width: 61.99375em)";

function subscribeMobileViewport(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(MOBILE_VIEWPORT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Whether the viewport is below `md`. The server and the first client render
 * answer `false` (desktop), so hydration matches; mobile browsers re-render once.
 */
export function useIsMobileViewport() {
  return React.useSyncExternalStore(
    subscribeMobileViewport,
    () =>
      typeof window.matchMedia === "function" &&
      window.matchMedia(MOBILE_VIEWPORT_QUERY).matches,
    () => false,
  );
}

/**
 * Use a version of a presenter that has been overridden by the app. Below `md`
 * a `mobilePresenters` entry (web only) takes precedence.
 * @param key
 */
export function usePresenter<K extends keyof UIPresenterRegistry>(key: K) {
  const presenters = usePresenters();
  const { mobilePresenters } = useContext(PresenterContext);
  const isMobileViewport = useIsMobileViewport();
  return (
    (isMobileViewport ? mobilePresenters[key] : undefined) ?? presenters[key]
  );
}

export function useAuthPath() {
  return useHooks().authPath ?? "/auth";
}

const useNoGameSearch = (): undefined => undefined;

/**
 * Opens the game search, or `undefined` when the app has no search to open. The registered hook
 * never changes for the lifetime of an app, so choosing it here keeps hook order stable.
 */
export function useOpenGameSearch(): (() => void) | undefined {
  const { useOpenGameSearch: override } = useHooks();
  return (override ?? useNoGameSearch)();
}

const useSplashAlwaysDone = (): boolean => true;

/**
 * Whether the app's launch splash is gone. Always true unless the app registers `useEntrySplashDone`.
 * The registered hook never changes for the lifetime of an app, so choosing it here keeps hook order stable.
 */
export function useEntrySplashDone(): boolean {
  const { useEntrySplashDone: override } = useHooks();
  return (override ?? useSplashAlwaysDone)();
}

/** Whether game reads may resolve the viewer's custom covers. Defaults to true. */
export function usePersonalizeGameCovers() {
  return useHooks().personalizeGameCovers ?? true;
}

/**
 * Opens an external URL (Stripe Checkout/Customer Portal). The app can replace
 * the browser navigation with a native in-app browser.
 */
export function useOpenExternalUrl() {
  const { openExternalUrl } = useHooks();

  return (
    openExternalUrl ??
    ((url: string) => {
      window.location.assign(url);
    })
  );
}

/** Opens the share sheet; the app can replace the Web Share API with a native one. */
export function useShareText() {
  const { shareText } = useHooks();
  return (
    shareText ??
    (async (text: string) => {
      if (!navigator.share) throw new Error("Sharing is not supported");
      try {
        await navigator.share({ text });
        return true;
      } catch (error) {
        if ((error as Error).name === "AbortError") return false;
        throw error;
      }
    })
  );
}

/**
 * Opens the share sheet for a generated file. The app can replace the Web Share
 * API with a native one (Capacitor's Share on mobile).
 */
export function useShareFile() {
  const { shareFile } = useHooks();
  return (
    shareFile ??
    (async ({ file, title, text, url }: ShareFilePayload) => {
      if (!navigator.share) throw new Error("Sharing is not supported");
      try {
        await navigator.share({ files: [file], title, text, url });
        return true;
      } catch (error) {
        if ((error as Error).name === "AbortError") return false;
        throw error;
      }
    })
  );
}

/**
 * Saves a generated file. On the web this is the browser download; the mobile
 * app stores it in the documents folder instead (see `saveFile` in the hook
 * registry) and resolves to `true` so the caller can confirm it.
 */
export function useSaveFile() {
  const { saveFile } = useHooks();
  return (
    saveFile ??
    (async (file: File) => {
      downloadFile(file);
      return false;
    })
  );
}
