import type { CaptureResult } from "posthog-js";
import posthog from "posthog-js";

const PRIVATE_PARAM_KEYS = [
  "sig",
  "oauth_query",
  "access_token",
  "refresh_token",
  "id_token",
  "code",
  "cookie",
  "openid.oa2.authorization_code",
  "openid.oa2.code_challenge",
];

const PRIVATE_PARAM_START =
  /[?#&](?:sig|oauth_query|access_token|refresh_token|id_token|code|cookie|openid\.oa2\.authorization_code|openid\.oa2\.code_challenge)(?:[=&#]|$)/;

/**
 * Cheap screen for `isPrivateAuthUrl`: a private URL has "auth" in its path or one of the keys in
 * its query or hash. Keys the URL parser would decode (`%`) or join (tabs and newlines are
 * stripped) fall through to the full check.
 */
function maybePrivateAuthUrl(value: string) {
  if (value.includes("auth")) return true;
  if (!value.includes("?") && !value.includes("#")) return false;
  return (
    value.includes("%") ||
    /[\t\n\r]/.test(value) ||
    PRIVATE_PARAM_START.test(value)
  );
}

export function isPrivateAuthUrl(value: string) {
  // Session replay snapshots go through `beforeOAuthCapture`, so this runs on every string of the
  // DOM. Parsing each one as a URL kept the main thread busy for hundreds of milliseconds.
  if (!maybePrivateAuthUrl(value)) return false;
  try {
    const url = new URL(value, "https://local.invalid");
    if (
      /\/(?:auth|oauth\/consent)\/?$/.test(url.pathname) ||
      /\/connections\/[^/]+\/auth\/(?:init|callback)\/?$/.test(url.pathname)
    ) {
      return true;
    }
    const hashParams = new URLSearchParams(url.hash.slice(1));
    return PRIVATE_PARAM_KEYS.some(
      (key) => url.searchParams.has(key) || hashParams.has(key),
    );
  } catch {
    return false;
  }
}

const PRIVATE_PROPERTY_KEY =
  /^(sig|oauth_query|ba_param|state|code|code_challenge|access_token|refresh_token|id_token|cookie|openid\.oa2\.authorization_code|openid\.oa2\.code_challenge)$/i;

/** Returns `value` itself when nothing in it needs scrubbing, so large payloads are not copied. */
function scrubAuthUrls(value: unknown): unknown {
  if (typeof value === "string") {
    return isPrivateAuthUrl(value) ? "[authorization URL removed]" : value;
  }
  if (Array.isArray(value)) {
    let copy: unknown[] | undefined;
    for (let index = 0; index < value.length; index++) {
      const item = value[index];
      const scrubbed = scrubAuthUrls(item);
      if (scrubbed !== item) {
        copy ??= value.slice();
        copy[index] = scrubbed;
      }
    }
    return copy ?? value;
  }
  if (value && typeof value === "object") {
    let copy: Record<string, unknown> | undefined;
    for (const [key, item] of Object.entries(value)) {
      const scrubbed = PRIVATE_PROPERTY_KEY.test(key)
        ? "[removed]"
        : scrubAuthUrls(item);
      if (scrubbed !== item) {
        copy ??= { ...value };
        copy[key] = scrubbed;
      }
    }
    return copy ?? value;
  }
  return value;
}

export function beforeOAuthCapture(
  event: CaptureResult | null,
): CaptureResult | null {
  if (
    !event ||
    (typeof window !== "undefined" && isPrivateAuthUrl(window.location.href)) ||
    (typeof event.properties?.$current_url === "string" &&
      isPrivateAuthUrl(event.properties.$current_url))
  )
    return null;
  return {
    ...event,
    properties: scrubAuthUrls(event.properties) as CaptureResult["properties"],
  };
}

/** Called at routeChangeStart, before the private page or its query can be recorded. */
export function protectOAuthPage(url: string) {
  const privatePage = isPrivateAuthUrl(url);
  posthog.set_config({
    autocapture: !privatePage,
    disable_session_recording: privatePage,
  });
  if (privatePage) posthog.stopSessionRecording();
}
