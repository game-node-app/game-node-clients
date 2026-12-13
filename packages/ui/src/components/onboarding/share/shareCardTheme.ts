/**
 * Palette of the share card. It is read from the active theme's CSS variables
 * when the card is drawn, so a dark-theme player shares a dark card and the
 * lands of the light theme share theirs. The fallbacks are the default dark
 * values, only used before the theme stylesheet is mounted (SSR snapshots).
 */
export interface ShareCardTheme {
  background: string;
  surface: string;
  raised: string;
  text: string;
  dimmed: string;
  line: string;
  brand: string;
  brandInk: string;
  success: string;
  fontFamily: string;
  monoFamily: string;
}

// theme-exempt: canvas artwork reads the active theme tokens; these are only the pre-mount fallbacks
const FALLBACK_THEME: ShareCardTheme = {
  background: "#111111",
  surface: "#161616",
  raised: "#222222",
  text: "#FFFFFF",
  dimmed: "#ADADAD",
  line: "#2A2A2A",
  brand: "#F15025",
  brandInk: "#111111",
  success: "#3DD68C",
  fontFamily: "Roboto, sans-serif",
  monoFamily: "ui-monospace, monospace",
};

export function readShareCardTheme(
  element?: HTMLElement | null,
): ShareCardTheme {
  const root =
    element ??
    (typeof document !== "undefined" ? document.documentElement : null);

  if (!root || typeof window === "undefined") return FALLBACK_THEME;

  const style = window.getComputedStyle(root);
  const read = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;

  return {
    background: read("--gn-background", FALLBACK_THEME.background),
    surface: read("--gn-surface", FALLBACK_THEME.surface),
    raised: read("--gn-panel-raised", FALLBACK_THEME.raised),
    text: read("--gn-text", FALLBACK_THEME.text),
    dimmed: read("--gn-dimmed-2", FALLBACK_THEME.dimmed),
    line: read("--gn-line", FALLBACK_THEME.line),
    brand: read("--gn-brand", FALLBACK_THEME.brand),
    brandInk: read("--gn-brand-filled-text", FALLBACK_THEME.brandInk),
    success: read("--gn-status-success-text", FALLBACK_THEME.success),
    fontFamily: read("--gn-font", FALLBACK_THEME.fontFamily),
    monoFamily: read("--gn-font-mono", FALLBACK_THEME.monoFamily),
  };
}
