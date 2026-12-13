import type { OnboardingFocusMode } from "./types";

/**
 * Counted steps of the wide (>= md) flow. Welcome and done are not counted, and
 * preferences is the last one. Step numbers shown in the UI are 1-based.
 */
export const ONBOARDING_WIDE_STEPS = [
  "identity",
  "stores",
  "games",
  "preferences",
] as const;

export const ONBOARDING_WIDE_STEP_TOTAL = ONBOARDING_WIDE_STEPS.length;

/**
 * Counted steps of the compact (< md) flow: the library visibility choice is
 * folded into games, which then finishes the flow. Step numbers are 1-based.
 */
export const ONBOARDING_COMPACT_STEPS = [
  "identity",
  "stores",
  "games",
] as const;

export const ONBOARDING_COMPACT_STEP_TOTAL = ONBOARDING_COMPACT_STEPS.length;

/** Focus modes in the order the preferences step offers them. */
export const ONBOARDING_FOCUS_MODES: readonly OnboardingFocusMode[] = [
  "track",
  "backlog",
  "community",
];

/** Recommendations unlock once this many games are marked. */
export const ONBOARDING_FAVORITE_LIMIT = 5;

/** Auto-favorite newly picked games up to the profile's 10-slot favorites shelf. */
export const ONBOARDING_AUTO_FAVORITE_LIMIT = 10;

/** Safety cap of the games step selection. */
export const ONBOARDING_PICK_LIMIT = 50;

/** Maximum length of the short profile line. */
export const ONBOARDING_BIO_MAX_LENGTH = 120;

/** Height of the atmospheric image at the top of every step. */
export const ONBOARDING_BACKDROP_HEIGHT = 620;

/** Cross-fade between two atmospheric images. */
export const ONBOARDING_BACKDROP_CROSSFADE_MS = 600;

/**
 * Motion spec of the living mural: one 795px cycle takes 18s. The duration of
 * each track is derived from its own cycle length so every track moves at the
 * same speed. Reduced motion pauses every track.
 */
export const ONBOARDING_MARQUEE_CYCLE_MS = 18000;
export const ONBOARDING_MARQUEE_REFERENCE_CYCLE_PX = 795;

/**
 * Track geometry of the cover wall. `copies` is how many times a track is
 * repeated in the DOM; the loop translates exactly one copy. Skins: columns
 * replicate the wide mural, rows the compact one.
 */
export const ONBOARDING_COVER_WALL = {
  copies: 4,
  columns: {
    tracks: 3,
    tileWidth: 184,
    tileHeight: 247,
    gap: 18,
    minTilesPerTrack: 3,
  },
  rows: {
    tracks: 2,
    tileWidth: 110,
    tileHeight: 148,
    gap: 12,
    minTilesPerTrack: 4,
  },
} as const;
