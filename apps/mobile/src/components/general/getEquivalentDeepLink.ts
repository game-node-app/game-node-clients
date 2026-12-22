import {
  getCurrentTab,
  getTabAwareHref,
  LEGACY_WRAPPED_PATH,
  MOBILE_TABS,
  WRAPPED_TAB_PATH,
} from "@/util/getTabAwareHref";
import { hasExploreFilterQuery } from "@/util/exploreRoutes";
import { matchPath } from "react-router";

const TAB_PREFIX = new RegExp(`^/(?:${MOBILE_TABS.join("|")})(?=/)`);

/**
 * Tabs with a one-segment `:userId` route (`/profile/:id`, `/library/:id`). A
 * shared profile address (`gamenode.app/<slug>`) opened from one of them would
 * be read as a user id, so it opens in a tab that resolves the address. The
 * other tabs have no such route.
 */
const ADDRESS_TABS = new Set(
  MOBILE_TABS.filter((tab) => tab !== "library" && tab !== "profile"),
);

/** A path with a single segment, like a profile address (`/lamarck`). */
function isRootPath(pathname: string) {
  return pathname.replace(/\/+$/, "").indexOf("/", 1) === -1;
}

/**
 * Open shared routes in the current tab. Wrapped links from widgets and the
 * website address the dedicated Wrapped tab.
 */
export function getEquivalentDeepLink(slug: string) {
  // Whole segment only: `/search-lover` is a profile address.
  if (/^\/search(?=[/?#]|$)/.test(slug)) {
    return "/home";
  }
  if (slug.startsWith("/m/auth")) {
    return slug;
  }

  const pathname = slug.split(/[?#]/, 1)[0];
  // The games screen opens inside the current tab, so the Explore tab keeps the
  // feed. Older shared filter links still address `/explore`.
  if (
    pathname === "/explore/games" ||
    (pathname === "/explore" &&
      hasExploreFilterQuery(slug.slice(pathname.length).split("#", 1)[0]))
  ) {
    return getTabAwareHref("/explore/games" + slug.slice(pathname.length));
  }
  if (matchPath(pathname, { path: LEGACY_WRAPPED_PATH, exact: true })) {
    return WRAPPED_TAB_PATH + slug.slice(pathname.length);
  }
  if (
    pathname === WRAPPED_TAB_PATH ||
    pathname.startsWith(`${WRAPPED_TAB_PATH}/`)
  ) {
    return slug;
  }

  // Tab roots open their own tab instead of turning the tab name into a route
  // segment of the current one.
  const rootSegment = pathname.replace(/\/+$/, "").slice(1);
  if (MOBILE_TABS.includes(rootSegment)) {
    return slug;
  }

  if (isRootPath(pathname) && !ADDRESS_TABS.has(getCurrentTab())) {
    return getTabAwareHref(slug, "home");
  }

  return getTabAwareHref(slug.replace(TAB_PREFIX, ""));
}
