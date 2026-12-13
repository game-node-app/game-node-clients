import { useEffect, useRef } from "react";
import { App, URLOpenListenerEvent } from "@capacitor/app";
import { useHistory } from "react-router-dom";
import { Browser } from "@capacitor/browser";
import { getEquivalentDeepLink } from "@/components/general/getEquivalentDeepLink";
import {
  getAppUrlTarget,
  isBrowserOAuthUrl,
} from "@/components/general/getAppUrlTarget";

import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";

const AppUrlListener = () => {
  const { t } = useTranslation();
  const history = useHistory();
  // The launch URL stays the same for the whole app session; read it once even
  // if StrictMode runs the effect twice.
  const launchUrlRead = useRef(false);

  useEffect(() => {
    const handleUrl = (rawUrl: string) => {
      if (isBrowserOAuthUrl(rawUrl)) {
        void Browser.open({ url: rawUrl }).catch(() => {
          notifications.show({
            color: "red",
            message: t("mcp.oauthBrowserError"),
          });
        });
        return;
      }
      const slug = getAppUrlTarget(rawUrl);
      if (slug == null) return;
      const url = new URL(rawUrl);
      if (url.pathname.startsWith("/connections/callback/")) {
        void Browser.close().catch(console.error);
      }
      history.push(getEquivalentDeepLink(slug));
    };

    const listener = App.addListener(
      "appUrlOpen",
      (event: URLOpenListenerEvent) => handleUrl(event.url),
    );

    // A cold start never reaches the plugin's `handleOnNewIntent`: Android keeps
    // the App Link in the launch intent, so read it once on mount.
    if (!launchUrlRead.current) {
      launchUrlRead.current = true;
      void App.getLaunchUrl()
        .then((launch) => {
          if (launch?.url) handleUrl(launch.url);
        })
        .catch(console.error);
    }

    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, [history, t]);

  return null;
};

export default AppUrlListener;
