import { defineTheme } from "../defineTheme";

/**
 * Light: GameNode's identity (orange accent, 0.5rem radius, Roboto) on a
 * neutral white/grey canvas. A palette-only theme: the layout stays the default
 * experience.
 *
 * The generator derives scales assuming a dark UI, so every derived value that
 * would end up unreadable on white is pinned here: paper/dark/brand ramps,
 * lines, dimmed and text tones, status texts, navigation and Ionic surfaces.
 * Text pairs keep at least 4.5:1 on `background`. Color literals are allowed in
 * theme definition files.
 */
export const lightTheme = defineTheme({
  id: "light",
  labelKey: "settings.appearance.theme.light",
  colorScheme: "light",
  tokens: {
    background: "#E4E4E7",
    surface: "#F1F1F3",
    text: "#18181B",
    textMuted: "#52525B",
    border: "#C4C4CA",
    accent: "#C8401C",
    accentContrast: "#FFFFFF",
    focus: "#18181B",
    success: "#0B7A4B",
    warning: "#9A5B00",
    danger: "#C4262A",
  },
  radius: "0.5rem",
  font: "Roboto, Roboto Fallback",
  overrides: {
    // Lighter steps are text tones on dark themes; on white they get darker.
    brand: {
      0: "#3B1308",
      1: "#531A0B",
      2: "#6E230F",
      3: "#8A2C13",
      4: "#A63517",
      5: "#C8401C",
      6: "#D4562F",
      7: "#DE7452",
      8: "#EA9C82",
      9: "#F5C7B8",
    },
    // paper-0 is cards/inputs (surface-raised), paper-7 the app background.
    paper: {
      0: "#F1F1F3",
      1: "#E6E6E9",
      2: "#EBEBED",
      3: "#EDEDEF",
      4: "#E2E2E5",
      5: "#E9E9EC",
      6: "#E6E6E9",
      7: "#E4E4E7",
      8: "#EBEBEE",
    },
    // Mantine `dark` ramp is the text ramp on a light theme.
    dark: {
      0: "#18181B",
      1: "#27272A",
      2: "#52525B",
      3: "#71717A",
      4: "#8E8E98",
      5: "#C4C4CA",
      6: "#D4D4D8",
      7: "#DCDCE0",
      8: "#E4E4E7",
      9: "#EBEBED",
    },
    secondary: "#F1F1F3",
    tertiary: "#9C3417",
    brandTint: "#F0D6CC",
    line: { default: "#C4C4CA", strong: "#8E8E98" },
    dimmed: { default: "#52525B", 1: "#52525B", 2: "#3F3F46", 3: "#5F5F68" },
    textTones: {
      pale: "#09090B",
      chalk: "#18181B",
      bright: "#18181B",
      subtle: "#3F3F46",
      soft: "#3F3F46",
      quiet: "#52525B",
      faint: "#5F5F68",
      gray300: "#3F3F46",
      neutral300: "#3F3F46",
      neutral200: "#27272A",
      gray100: "#18181B",
      mantineGray4: "#3F3F46",
      onBrand: "#FFFFFF",
      onBrandAlt: "#FFFFFF",
    },
    category: {
      news: "#1864AB",
      review: "#862E9C",
      article: "#0B7285",
    },
    // Fixed dark card fills become white/grey paper.
    panel: {
      base: "#F1F1F3",
      deep: "#F1F1F3",
      inset: "#E4E4E7",
      raised: "#E2E2E5",
      line: "#D4D4D8",
      edge: "#C4C4CA",
      tint: "#F3E4DD",
      floor: "#EBEBED",
      veil: "#F1F1F3",
      rail: "#D4D4D8",
      board: "#E4E4E7",
      boardDot: "#C4C4CA",
    },
    // Imagery gets a white wash and ink text instead of a black scrim.
    media: {
      scrim: "#E4E4E7",
      scrimStrong: "#F1F1F3",
      contentScrimOpacity: 0.92,
      fade: "#E4E4E7",
      text: "#18181B",
      textMuted: "#3F3F46",
      textDim: "#52525B",
      placeholder: "#D4D4D8",
    },
    premium: {
      base: "#6B21D6",
      text: "#5B1FB5",
      soft: "#6B21D6",
      bright: "#4A1696",
    },
    chart: { primary: "#C8401C" },
    level: { text: "#52525B", border: "#8E8E98" },
    status: {
      successText: "#0A7246",
      warningText: "#8A5200",
      dangerStrong: "#C4262A",
      dangerText: "#B42024",
    },
    nav: {
      canvas: "#E4E4E7",
      surface: "#F1F1F3",
      raised: "#E2E2E5",
      border: "#C4C4CA",
      text: "#18181B",
      muted: "#52525B",
      danger: "#B42024",
      accentSubtle: "rgba(200, 64, 28, 0.1)",
    },
    textColor: "#18181B",
    textEmphasis: "#09090B",
    accentText: "#B0361A",
    // Scrims sit over artwork, so they stay dark.
    scrim: "#18181B",
    mobile: {
      buttonBorder: "#C4C4CA",
      tabText: "#18181B",
      menuCanvas: "#F1F1F3",
      menuDanger: "#B42024",
      splashBackground: "#E4E4E7",
      systemBarBackground: "#E4E4E7",
    },
    state: { played: "#0B7A4B", playedTint: "#DDF3E8" },
    mantine: {
      fontFamily: "Roboto, Roboto Fallback",
      body: "#E4E4E7",
      text: "#18181B",
      dimmed: "#52525B",
      radius: "0.5rem",
    },
    ionic: {
      colors: {
        primary: { base: "#C8401C", contrast: "#FFFFFF" },
        light: { base: "#F1F1F3", contrast: "#18181B" },
        medium: { base: "#71717A", contrast: "#FFFFFF" },
        dark: { base: "#18181B", contrast: "#FFFFFF" },
      },
      surfaces: {
        background: "#E4E4E7",
        text: "#18181B",
        toolbarBackground: "#F1F1F3",
        tabBarBackground: "#F1F1F3",
        itemBackground: "#F1F1F3",
        cardBackground: "#F1F1F3",
        modalBackground: "#E4E4E7",
      },
    },
  },
});
