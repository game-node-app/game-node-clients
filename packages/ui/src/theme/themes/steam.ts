import { defineTheme } from "../defineTheme";

/**
 * Steam-inspired theme: navy background, Steam blue accent, cool grey text.
 *
 * Same binding as Xbox: no `experience` and no `screens`, so the shell and every
 * view are GameNode's and only the palette, font, radius and pinned overrides
 * differ. Only the colors are inspired by the store; no Valve assets are used.
 * Status colors keep GameNode's semantics so success/warning/danger stay
 * distinguishable from the blue accent.
 *
 * Text on the accent is near-black (`accentContrast`): white on #66C0F4 would
 * be about 1.9:1.
 */
export const steamTheme = defineTheme({
  id: "steam",
  labelKey: "settings.appearance.theme.steam",
  colorScheme: "dark",
  tokens: {
    background: "#171D25",
    surface: "#1B2838",
    text: "#E6EEF5",
    textMuted: "#9BA6B0",
    border: "#2A3B4F",
    accent: "#66C0F4",
    accentContrast: "#0B1722",
    focus: "#9FD8F8",
    success: "#5BA32B",
    warning: "#FE9B0E",
    danger: "#EC2D30",
  },
  radius: "3px",
  font: '"Motiva Sans", Arial, var(--gn-font-inter, Inter), Roboto, sans-serif',
  overrides: {
    textTones: {
      pale: "#E1EAF1",
      chalk: "#D2DEE8",
      bright: "#C7D5E0",
      subtle: "#A9B7C4",
      soft: "#A0AEBB",
      quiet: "#8F98A0",
      faint: "#7D8791",
      gray300: "#C7D5E0",
      neutral300: "#C7D5E0",
      neutral200: "#DCE6EE",
      gray100: "#EDF3F8",
      mantineGray4: "#C7D5E0",
      onBrand: "#0B1722",
      onBrandAlt: "#0B1722",
    },
    category: {
      news: "#66C0F4",
      review: "#DA77F2",
      article: "#38D9A9",
    },
    panel: {
      base: "#1B2838",
      deep: "#1A2432",
      inset: "#223247",
      raised: "#263850",
      line: "#2A3B4F",
      edge: "#32465E",
      tint: "#14283A",
      floor: "#141A22",
      veil: "rgba(8, 12, 18, 0.5)",
      rail: "#22303F",
      board: "#16202B",
      boardDot: "#2A3A4D",
    },
    status: {
      successText: "#3DD68C",
      warningText: "#F5A524",
      dangerStrong: "#E5484D",
      dangerText: "#FF6369",
    },
    accentText: "#66C0F4",
    media: {
      scrim: "#0A0F16",
      scrimStrong: "#0B121B",
      fade: "#0B121B",
      text: "#FFFFFF",
      textMuted: "#D5E0EA",
      textDim: "#B2C0CC",
      placeholder: "#1E2B3A",
    },
  },
});
