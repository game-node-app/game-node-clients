import type { ParsedUrlQuery } from "querystring";
import { parseFeedPostId } from "@repo/ui";
import { DEFAULT_SITE_LOCALE, localizedPath } from "./seo";

/** Canonical path of the combined posts + captures feed. */
export const FEED_PATH = "/explore";

export { parseFeedPostId };

/**
 * Destination of the retired `/captures` and `/posts` URLs: `/explore` in the
 * same locale, keeping only a usable `postId`.
 */
export function getLegacyFeedRedirectDestination(
  query: ParsedUrlQuery,
  options: { locale?: string } = {},
): string {
  const base = localizedPath(
    options.locale ?? DEFAULT_SITE_LOCALE,
    FEED_PATH,
  );
  const raw = query.postId;
  const postId =
    typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : undefined;
  return postId ? `${base}?postId=${encodeURIComponent(postId)}` : base;
}

const SESSION_COOKIES = new Set([
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
]);

/**
 * Whether the request may be signed in. The server cannot resolve the viewer
 * id, and an anonymous feed carries `isLiked: false`, so it is only safe to
 * prefetch the feed for requests without a session cookie.
 */
export function hasSessionCookie(cookieHeader: string | undefined): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.split(";").some((part) => {
    const name = part.split("=")[0]?.trim();
    return name !== undefined && SESSION_COOKIES.has(name);
  });
}
