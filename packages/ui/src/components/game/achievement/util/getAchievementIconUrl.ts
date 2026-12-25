const STEAM_LEGACY =
  /^https?:\/\/steamcdn-a\.akamaihd\.net\/steamcommunity\/public\/images\/apps\//;
const STEAM_CURRENT =
  "https://shared.akamai.steamstatic.com/community_assets/images/apps/";

/**
 * Steam's legacy image host answers 404 for icons of recent games; the current
 * one serves both old and new ones.
 */
export function getAchievementIconUrl<T extends string | null | undefined>(
  url: T,
): T | string {
  return url ? url.replace(STEAM_LEGACY, STEAM_CURRENT) : url;
}
