/**
 * Shared types and token maps of the library primitives.
 *
 * Everything here is presentation only: the components that consume these
 * types receive data through props and never fetch it. Colours come from the
 * theme tokens (`nav-*`, `brand`, `status-*`, `dimmed-*`), following the
 * mapping documented in the change design (design.md §4).
 *
 * The entry status and cover size vocabularies live in `library/state`; the
 * primitives only paint them, so the same union is imported instead of being
 * redeclared (a second export would collide in the barrel).
 */

import type { LibraryEntryStatus } from "#@/components/library/state";

/** Translation key of a status label (`library.status.*`). */
export function getLibraryStatusLabelKey(status: LibraryEntryStatus) {
  return `library.status.${status}` as const;
}

export interface LibraryStatusTokens {
  /** Text, dot and icon colour of the status. */
  text: string;
  /** Background of the status dot. */
  dot: string;
  /** Tinted background of the status pill. */
  background: string;
  /** Hover/focus ring tone of the status dot when it is interactive. */
  ring: string;
}

/**
 * Figma "Library/Status pill" colours mapped to theme tokens.
 * `planned` is the only neutral one: it uses the raised surface and the
 * secondary text tone instead of a tinted status colour.
 */
export const LIBRARY_STATUS_TOKENS: Record<
  LibraryEntryStatus,
  LibraryStatusTokens
> = {
  playing: {
    text: "text-brand",
    dot: "bg-brand",
    background:
      "bg-[color-mix(in_srgb,var(--gn-brand)_12%,var(--gn-paper-0))]",
    ring: "ring-brand/40",
  },
  finished: {
    text: "text-status-success-text",
    dot: "bg-status-success-text",
    background:
      "bg-[color-mix(in_srgb,var(--gn-status-success-text)_12%,var(--gn-paper-0))]",
    ring: "ring-status-success-text/40",
  },
  planned: {
    text: "text-dimmed-2",
    dot: "bg-dimmed-2",
    background: "bg-nav-raised",
    ring: "ring-dimmed-2/40",
  },
  dropped: {
    text: "text-status-danger-text",
    dot: "bg-status-danger-text",
    background:
      "bg-[color-mix(in_srgb,var(--gn-status-danger-text)_10%,var(--gn-paper-0))]",
    ring: "ring-status-danger-text/40",
  },
  ongoing: {
    text: "text-status-warning-text",
    dot: "bg-status-warning-text",
    background:
      "bg-[color-mix(in_srgb,var(--gn-status-warning-text)_10%,var(--gn-paper-0))]",
    ring: "ring-status-warning-text/40",
  },
};

/**
 * A removable chip rendered by the no-results state. This is the renderable
 * shape (already-translated label and value); `library/state` produces the
 * unfiltered `LibraryActiveFilterChip` data that the filters UI turns into it.
 */
export interface LibraryNoResultsChip {
  /** Stable identity of the filter group (e.g. `platforms`). */
  key: string;
  /** Group label, without the colon ("Plataforma"). */
  label: string;
  /** Human-readable selected values ("PC, PS5"). */
  value: string;
  /** Removes only this filter group when provided. */
  onRemove?: () => void;
}
