import { defineTheme } from "../defineTheme";

/**
 * Nintendo-inspired theme: light, near-white surfaces, ink text and Nintendo red
 * accent.
 *
 * Same binding as Xbox: no `experience` and no `screens`, so only the palette,
 * font, radius and pinned overrides differ from GameNode. Only the colors are
 * inspired by the store; no Nintendo assets are used.
 *
 * The generator derives scales assuming a dark UI, so every derived value that
 * would be unreadable on a light background is pinned here (brand/paper/dark
 * ramps, lines, dimmed tones, status texts, navigation and Ionic surfaces).
 * Text pairs keep at least 4.5:1 on `background` (checked by the mobile theme
 * tests). Red is reserved for the accent: danger uses a deeper crimson so the
 * two stay distinguishable.
 */
export const nintendoTheme = defineTheme({
  id: "nintendo",
  labelKey: "settings.appearance.theme.nintendo",
  colorScheme: "light",
  tokens: {
    background: "#F2F2F2",
    surface: "#FFFFFF",
    text: "#1A1A1A",
    textMuted: "#5C5C5C",
    border: "#D4D4D4",
    accent: "#E60012",
    accentContrast: "#FFFFFF",
    focus: "#1A1A1A",
    success: "#2E7D32",
    warning: "#8A5A00",
    danger: "#8F0019",
  },
  radius: "12px",
  font: '"Helvetica Neue", Helvetica, Arial, var(--gn-font-inter, Inter), Roboto, sans-serif',
  overrides: {
    // Lighter steps are text tones on dark themes; on a light page they get darker.
    brand: {
      0: "#5C0008",
      1: "#70000A",
      2: "#85000D",
      3: "#9A0010",
      4: "#B00014",
      6: "#EA3342",
      7: "#EE5C68",
      8: "#F28590",
      9: "#F6AEB5",
    },
    // paper-0 is cards/inputs (surface-raised), paper-7 the app background.
    paper: {
      0: "#FFFFFF",
      1: "#F7F7F7",
      2: "#FBFBFB",
      3: "#F9F9F9",
      4: "#F0F0F0",
      5: "#F5F5F5",
      6: "#EFEFEF",
      7: "#F2F2F2",
      8: "#FAFAFA",
    },
    // Mantine `dark` ramp is the text ramp on a light theme.
    dark: {
      0: "#1A1A1A",
      1: "#2B2B2B",
      2: "#5C5C5C",
      3: "#7A7A7A",
      4: "#BDBDBD",
      5: "#CCCCCC",
      6: "#DADADA",
      7: "#E6E6E6",
      8: "#EFEFEF",
      9: "#F7F7F7",
    },
    secondary: "#FFFFFF",
    tertiary: "#0076A8",
    brandTint: "#FCE6E8",
    line: { default: "#D4D4D4", strong: "#8A8A8A" },
    dimmed: { default: "#5C5C5C", 1: "#4A4A4A", 2: "#444444", 3: "#5C5C5C" },
    textTones: {
      pale: "#111111",
      chalk: "#1A1A1A",
      bright: "#1A1A1A",
      subtle: "#4A4A4A",
      soft: "#444444",
      quiet: "#5C5C5C",
      faint: "#5C5C5C",
      gray300: "#333333",
      neutral300: "#333333",
      neutral200: "#1A1A1A",
      gray100: "#111111",
      mantineGray4: "#333333",
      onBrand: "#FFFFFF",
      onBrandAlt: "#FFFFFF",
    },
    category: {
      news: "#1A5280",
      review: "#6F3480",
      article: "#17594A",
    },
    // Fixed dark card fills become white cards on the light grey page.
    panel: {
      base: "#FFFFFF",
      deep: "#FFFFFF",
      inset: "#F2F2F2",
      raised: "#EBEBEB",
      line: "#D4D4D4",
      edge: "#CFCFCF",
      tint: "#F7F7F7",
      floor: "#FFFFFF",
      veil: "#FFFFFF",
      rail: "#EBEBEB",
      board: "#F7F7F7",
      boardDot: "#D4D4D4",
    },
    // Media pair: imagery gets a light wash and ink text instead of a black scrim.
    media: {
      scrim: "#F2F2F2",
      scrimStrong: "#FFFFFF",
      contentScrimOpacity: 0.92,
      fade: "#F2F2F2",
      text: "#1A1A1A",
      textMuted: "#333333",
      textDim: "#444444",
      placeholder: "#E6E6E6",
    },
    premium: {
      base: "#7A3FD1",
      text: "#5B2AA8",
      soft: "#6B3CC0",
      bright: "#3F1D80",
    },
    chart: { primary: "#C8000F" },
    level: { text: "#5C5C5C", border: "#8A8A8A" },
    status: {
      successText: "#1F5E24",
      warningText: "#6B4600",
      dangerStrong: "#8F0019",
      dangerText: "#8F0019",
    },
    nav: {
      canvas: "#F2F2F2",
      surface: "#FFFFFF",
      raised: "#FFFFFF",
      border: "#D4D4D4",
      text: "#1A1A1A",
      muted: "#5C5C5C",
      danger: "#8F0019",
      accentSubtle: "rgba(230, 0, 18, 0.08)",
    },
    textColor: "#1A1A1A",
    textEmphasis: "#000000",
    accentText: "#C8000F",
    // Scrims sit over artwork, so they stay dark.
    scrim: "#1A1A1A",
    mobile: {
      buttonBorder: "#D4D4D4",
      tabText: "#1A1A1A",
      menuCanvas: "#F2F2F2",
      menuDanger: "#8F0019",
      splashBackground: "#F2F2F2",
      systemBarBackground: "#F2F2F2",
    },
    state: { played: "#2E7D32", playedTint: "#DCEFDD" },
    mantine: {
      body: "#F2F2F2",
      text: "#1A1A1A",
      dimmed: "#5C5C5C",
      radius: "12px",
    },
    ionic: {
      colors: {
        primary: { base: "#E60012", contrast: "#FFFFFF" },
        light: { base: "#FFFFFF", contrast: "#1A1A1A" },
        medium: { base: "#6E6E6E", contrast: "#FFFFFF" },
        dark: { base: "#1A1A1A", contrast: "#FFFFFF" },
      },
      surfaces: {
        background: "#F2F2F2",
        text: "#1A1A1A",
        toolbarBackground: "#F2F2F2",
        tabBarBackground: "#FFFFFF",
        itemBackground: "#FFFFFF",
        cardBackground: "#FFFFFF",
        modalBackground: "#F2F2F2",
      },
    },
  },
});
