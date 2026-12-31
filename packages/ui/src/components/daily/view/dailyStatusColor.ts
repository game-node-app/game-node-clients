import { DAILY_RESULT_STYLES, DAILY_STATUS_KIND } from "#@/components/daily/util/dailyModes";

/** The Mantine color of a puzzle's status, or nothing when it wasn't started. */
export const dailyStatusColor = (result?: { status: string }) => {
  if (!result) return undefined;
  if (result.status === "in_progress") return "brand";
  return DAILY_RESULT_STYLES[DAILY_STATUS_KIND[result.status]].color;
};

/** A Mantine color mixed with the theme text, so small labels stay readable on light and dark surfaces. */
export const dailyTextColor = (color: string) =>
  `color-mix(in srgb, var(--mantine-color-${color}-filled) 60%, var(--gn-text))`;
