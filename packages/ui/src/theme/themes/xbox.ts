import { defineTheme } from "../defineTheme";

/**
 * Xbox-inspired theme (see the `xbox-theme` spec).
 *
 * Colors and radius follow the dark stylesheet of the Xbox web app
 * (play.xbox.com): slate backgrounds and surfaces, the app's action green and
 * a white focus ring (the green glow around it lives in the console CSS).
 * Status colors keep GameNode's semantics so success/warning/danger stay
 * distinguishable from the accent.
 *
 * Xbox uses Segoe, a Microsoft font that cannot be redistributed: it is only
 * picked up where the system has it (Windows). Elsewhere the stack falls back
 * to Open Sans, then Inter, then Roboto. The `console` experience and the
 * `xbox` screen pack are lazy, so registering this definition does not enable
 * or ship the Xbox UI by itself.
 */
export const xboxTheme = defineTheme({
  id: "xbox",
  labelKey: "settings.appearance.theme.xbox",
  colorScheme: "dark",
  tokens: {
    background: "#1A1B1E",
    surface: "#1E2023",
    text: "#FFFFFF",
    textMuted: "#ABACAE",
    border: "#2E3138",
    accent: "#007738",
    accentContrast: "#FFFFFF",
    focus: "#FFFFFF",
    success: "#0C9D61",
    warning: "#FE9B0E",
    danger: "#EC2D30",
  },
  radius: "8px",
  font: '"Segoe UI Variable", "Segoe UI", var(--gn-font-open-sans, "Open Sans"), var(--gn-font-inter, Inter), Roboto, sans-serif',
  experience: "console",
  screens: "xbox",
  overrides: {
    // Same fixed greys and card fills the components hard-coded before the
    // tone/panel tokens, so Xbox renders exactly as it did.
    textTones: {
      pale: "#E6E6E6",
      chalk: "#D9D9D9",
      bright: "#D0D0D0",
      subtle: "#ADADAD",
      soft: "#A6A6A6",
      quiet: "#8C8C8C",
      faint: "#7A7A7A",
      gray300: "#D1D5DB",
      neutral300: "#D4D4D4",
      neutral200: "#E5E5E5",
      gray100: "#F3F4F6",
      mantineGray4: "#CED4DA",
      onBrand: "#FFFFFF",
      onBrandAlt: "#FFFFFF",
    },
    category: {
      news: "#4DABF7",
      review: "#DA77F2",
      article: "#38D9A9",
    },
    panel: {
      base: "#1E2023",
      deep: "#17191B",
      inset: "#25282C",
      raised: "#27292C",
      line: "#2D3036",
      edge: "#3E434B",
      tint: "#1A120F",
      floor: "#17191B",
      veil: "rgba(0, 0, 0, 0.4)",
      rail: "#2D3036",
      board: "#15130F",
      boardDot: "#2E2A22",
    },
    // Media surface pair: the literals the trending hero and review cards
    // hard-coded (black wash, #0A0A0A card, white text over imagery).
    media: {
      scrim: "#000000",
      scrimStrong: "#0A0A0A",
      fade: "#0A0A0A",
      text: "#FFFFFF",
      textMuted: "#DBDBDB",
      textDim: "#B8B8B8",
      placeholder: "#1A1A1A",
    },
  },
});
