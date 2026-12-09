/**
 * Small formatting helpers shared by the picker views. They return data only:
 * the localized string comes from the `whatToPlay` translation keys.
 */

/** TTB seconds → rounded whole hours, or `null` when the seconds are unknown. */
export function formatTtbHours(seconds: number | null | undefined) {
  if (seconds == null || seconds <= 0) {
    return null;
  }

  return Math.round(seconds / 3600);
}

/**
 * Joins the parts of a meta line with the design separator (` · `), dropping
 * the missing ones. Returns `undefined` when nothing is left.
 */
export function joinPickerMeta(
  parts: Array<string | number | null | undefined>,
) {
  const present = parts
    .filter((part): part is string | number => part != null && part !== "")
    .map(String);

  return present.length > 0 ? present.join(" · ") : undefined;
}
