import { defineTheme } from "../defineTheme";

/**
 * PlayStation-inspired theme: deep blue background, PlayStation blue accent,
 * soft blue-white muted text.
 *
 * Same binding as Xbox: no `experience` and no `screens`, so only the palette,
 * font, radius and pinned overrides differ from GameNode. Only the colors are
 * inspired by the store; no Sony assets are used.
 *
 * White on the accent (#0070D1) is about 5:1, so `accentContrast` stays white.
 */
export const playstationTheme = defineTheme({
  id: "playstation",
  labelKey: "settings.appearance.theme.playstation",
  colorScheme: "dark",
  tokens: {
    background: "#04132F",
    surface: "#0A1D44",
    text: "#FFFFFF",
    textMuted: "#A9C4EB",
    border: "#1C3A73",
    accent: "#0070D1",
    accentContrast: "#FFFFFF",
    focus: "#5AA9FF",
    success: "#0C9D61",
    warning: "#FE9B0E",
    danger: "#EC2D30",
  },
  radius: "8px",
  font: '"SST", "Segoe UI", var(--gn-font-inter, Inter), Roboto, sans-serif',
  overrides: {
    textTones: {
      pale: "#EAF1FB",
      chalk: "#D9E5F6",
      bright: "#CCDBF1",
      subtle: "#B2C7E6",
      soft: "#A9BFE0",
      quiet: "#93ABD1",
      faint: "#869FC8",
      gray300: "#CCDBF1",
      neutral300: "#CCDBF1",
      neutral200: "#E1EBF8",
      gray100: "#F1F6FC",
      mantineGray4: "#C4D4EC",
      onBrand: "#FFFFFF",
      onBrandAlt: "#FFFFFF",
    },
    category: {
      news: "#4DABF7",
      review: "#DA77F2",
      article: "#38D9A9",
    },
    panel: {
      base: "#0A1D44",
      deep: "#081A3D",
      inset: "#0F2656",
      raised: "#14306A",
      line: "#1C3A73",
      edge: "#274A8A",
      tint: "#0B2A5E",
      floor: "#061633",
      veil: "rgba(2, 8, 22, 0.5)",
      rail: "#12295C",
      board: "#08183A",
      boardDot: "#1B3770",
    },
    status: {
      successText: "#3DD68C",
      warningText: "#F5A524",
      dangerStrong: "#E5484D",
      dangerText: "#FF6369",
    },
    accentText: "#5AA9FF",
    media: {
      scrim: "#02081A",
      scrimStrong: "#030B20",
      fade: "#030B20",
      text: "#FFFFFF",
      textMuted: "#DCE7F7",
      textDim: "#B6C8E6",
      placeholder: "#0C2050",
    },
  },
});
