export const WRAPPED_TAB_PATH = "/wrapped";
export const LEGACY_WRAPPED_PATH = `/:tab(home|library|explore|notifications|profile)${WRAPPED_TAB_PATH}`;

// Visual order of the mobile tab bar.
export const MOBILE_TABS = [
  "library",
  "explore",
  "home",
  "notifications",
  "wrapped",
];

/** Profile slug at the root, or behind the tab prefix deep links gain. */
export const PROFILE_ADDRESS_PATH = `/:tab(${MOBILE_TABS.join("|")})?/:slug([\\w-]+)`;

/**
 * The tab the app is currently inside, or the home tab when the current URL is
 * not inside one (e.g. the not-found page rendered for an unknown path).
 */
export function getCurrentTab(): string {
  const paths = window.location.pathname.split("/");
  return MOBILE_TABS.includes(paths[1]) ? paths[1] : "home";
}

/**
 * Retrieves a route with the current tab prefix appended to it.
 * @param targetUrl
 * @param tab tab to prefix with; defaults to the one the app is currently on
 */
export function getTabAwareHref(
  targetUrl: string,
  tab = getCurrentTab(),
): string {
  const normalizedTarget = targetUrl.startsWith("/")
    ? targetUrl
    : `/${targetUrl}`;
  return `/${tab}${normalizedTarget}`;
}
