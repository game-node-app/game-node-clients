/**
 * Shared types of the onboarding flow primitives. Data fetching and navigation
 * live in the hooks/context layers; these types describe only what the
 * presentational building blocks receive.
 */

/** A game cover on the wall, the shelf or the mini-passport. */
export interface OnboardingCover {
  id: string | number;
  url: string;
  name: string;
}

/** The living mural runs as three vertical columns or two horizontal rows. */
export type OnboardingCoverWallDirection = "columns" | "rows";

/** `stage` is the card inside the living stage; `hero` is the wide celebration card. */
export type OnboardingPassportSize = "stage" | "hero";

/** Connection state of a store row. */
export type OnboardingStoreState =
  | "available"
  | "syncing"
  | "connected"
  | "error";

/** Selection state of a game pick card. */
export type OnboardingGamePickState = "default" | "selected" | "favorite";

/** Visual state of the milestone banner. */
export type OnboardingMilestoneState = "progress" | "ready" | "unlocked";

/** Focus modes the flow can tune the home shortcuts for. */
export type OnboardingFocusMode = "track" | "backlog" | "community";

/** Every screen of the flow, in the order the wide layout visits them. */
export type OnboardingStep =
  | "welcome"
  | "identity"
  | "stores"
  | "games"
  | "preferences"
  | "done";

/** What adding a pick to the shelf does to the game's library entry. */
export type OnboardingPickStatus = "playing" | "finished" | "planned";

/**
 * Every status a library entry can have. `dropped` and `ongoing` exist only in
 * the library: the save endpoint cannot represent them, so a pick that found
 * them starts unconfirmed and is not saved until the user chooses a status.
 */
export type OnboardingLibraryStatus =
  | OnboardingPickStatus
  | "dropped"
  | "ongoing";

/** The viewer's own library entry for a game, as the pick starts from it. */
export interface OnboardingLibraryEntry {
  status: OnboardingLibraryStatus;
  isFavorite: boolean;
}

/** A game the flow marks for the shelf, mirroring the save endpoint. */
export interface OnboardingPick {
  gameId: number;
  name: string;
  coverUrl: string | null;
  heroUrl: string | null;
  genres: string[];
  status: OnboardingPickStatus;
  isFavorite: boolean;
  /**
   * Set when the game was already in the library: the pick starts from this
   * status/favourite and only an explicit change is sent. Unpicking it never
   * deletes the entry.
   */
  existing?: OnboardingLibraryEntry | null;
  /**
   * False while the pick shows a library status the save endpoint cannot
   * represent. Such a pick stays selected but is never sent until the user
   * picks one of the representable statuses.
   */
  isStatusConfirmed?: boolean;
}

/**
 * What a step passes to `togglePick`: search results and repository games both
 * fit, since every field but the id and name is optional.
 */
export interface OnboardingGameInput {
  id: number;
  name: string;
  coverUrl?: string | null;
  heroUrl?: string | null;
  genres?: string[];
  /** The viewer's own entry, when the grid already knows the game is owned. */
  existing?: OnboardingLibraryEntry | null;
}

/** One box of the passport stats strip. `value` is already formatted (counts, hours). */
export interface OnboardingPassportStat {
  label: string;
  value: string | number;
}
