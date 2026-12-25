import { useRouter } from "next/router";
import { DEFAULT_SITE_LOCALE, SITE_LOCALES } from "@/util/seo";

/** Public repository of the desktop app; its releases will be published here. */
export const DESKTOP_GITHUB_URL =
  "https://github.com/game-node-app/game-node-desktop";
export const DISCORD_URL = "https://discord.gg/3KKfabQE8R";

/**
 * Screens of the real app, one set per site locale, with intrinsic sizes.
 * They come from `gn.demo` of the desktop repository, running over a made-up
 * library.
 */
const DESKTOP_SCREENS = {
  library: { width: 2160, height: 1350 },
  "library-1080": { width: 1080, height: 675 },
  "night-play": { width: 2160, height: 1350 },
  "night-recap": { width: 2160, height: 1350 },
  "night-diary": { width: 2160, height: 1350 },
  "night-home": { width: 2160, height: 1350 },
  running: { width: 538, height: 718 },
  recap: { width: 840, height: 1050 },
  diary: { width: 1080, height: 651 },
  "home-top": { width: 1040, height: 410 },
  draw: { width: 846, height: 488 },
  palette: { width: 900, height: 778 },
  saves: { width: 870, height: 1050 },
  "card-month": { width: 1280, height: 720 },
  "card-session": { width: 960, height: 540 },
} as const;

export type DesktopScreen = keyof typeof DESKTOP_SCREENS;

/** `src` and size of a screen, in the language the visitor is reading. */
export function useDesktopScreens() {
  const { locale } = useRouter();
  const folder =
    SITE_LOCALES.find((known) => known === locale) ?? DEFAULT_SITE_LOCALE;

  return (screen: DesktopScreen) => ({
    src: `/img/desktop/${folder}/${screen}.webp`,
    ...DESKTOP_SCREENS[screen],
  });
}
