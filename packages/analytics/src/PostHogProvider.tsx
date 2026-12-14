import { PropsWithChildren, useEffect } from "react";
import { PostHogProvider as OriginalProvider } from "posthog-js/react";
import posthog from "posthog-js";
import {
  type AnalyticsSink,
  setAnalyticsSink,
  useTrackSignIn,
} from "@repo/ui";
import { usePostHogUserListener } from "#@/hooks/usePostHogUserListener";

import { beforeOAuthCapture, isPrivateAuthUrl } from "./oauthPrivacy";
import { runWhenPageIsPublic } from "./publicPageQueue";

interface Props extends PropsWithChildren {
  appName: string;
  posthogKey: string;
  posthogHost: string;
  enableDebug?: boolean;
  /** Send events as plain JSON. Needed where fetch is patched to native HTTP, which corrupts gzip bodies. */
  disableCompression?: boolean;
  /**
   * Starts session recording only once this settles (and the main thread is idle), instead of
   * during startup. The recorder's first full-page snapshot is long main-thread work, which on a
   * phone held the first screen back.
   */
  deferSessionRecordingUntil?: Promise<unknown>;
  /**
   * Where PostHog keeps its state. The default also mirrors the distinct and session ids to a
   * cookie on every save (each recorded event), and where `document.cookie` is a native call
   * (CapacitorCookies) that write alone took seconds of main thread per minute of use.
   */
  persistence?: "localStorage+cookie" | "localStorage";
}

const PostHogProvider = ({
  appName,
  posthogKey,
  posthogHost,
  enableDebug = false,
  disableCompression = false,
  deferSessionRecordingUntil,
  persistence = "localStorage+cookie",
  children,
}: Props) => {
  useEffect(() => {
    if (posthogKey && posthogHost) {
      const deferRecording = deferSessionRecordingUntil != undefined;
      posthog.init(posthogKey, {
        api_host: posthogHost,
        ui_host: "https://app.posthog.com",
        defaults: "2025-05-24",
        persistence,
        debug: enableDebug,
        disable_compression: disableCompression,
        before_send: beforeOAuthCapture,
        autocapture: !isPrivateAuthUrl(window.location.href),
        disable_session_recording:
          deferRecording || isPrivateAuthUrl(window.location.href),
        session_recording: {
          blockSelector: ".oauth-private",
          maskCapturedNetworkRequestFn: (request) =>
            isPrivateAuthUrl(window.location.href) ||
            isPrivateAuthUrl(request.name)
              ? null
              : request,
        },
      });
      posthog.register({ app_name: appName });
      const analyticsSink: AnalyticsSink = (name, properties, timestamp) => {
        runWhenPageIsPublic(() => {
          posthog.capture(name, properties, { timestamp });
        });
      };
      setAnalyticsSink(analyticsSink);
      if (deferRecording) {
        void deferSessionRecordingUntil.then(() => {
          const start = () => {
            // the remote config (sampling, triggers) still decides whether it records
            if (!isPrivateAuthUrl(window.location.href)) {
              posthog.startSessionRecording();
            }
          };
          if (typeof requestIdleCallback === "function") {
            requestIdleCallback(start, { timeout: 5000 });
          } else {
            setTimeout(start, 1000);
          }
        });
      }
      return () => {
        setAnalyticsSink(null);
      };
    } else {
      console.warn(
        "PostHog key or host not set. Analytics functionality will not be available.",
      );
    }
  }, [
    appName,
    deferSessionRecordingUntil,
    disableCompression,
    enableDebug,
    persistence,
    posthogHost,
    posthogKey,
  ]);

  usePostHogUserListener();
  useTrackSignIn();

  return <OriginalProvider client={posthog}>{children}</OriginalProvider>;
};

export { PostHogProvider };
