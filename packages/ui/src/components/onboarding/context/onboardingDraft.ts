import {
  OnboardingFocusMode as ApiOnboardingFocusMode,
  OnboardingStatus,
  OnboardingStep as ApiOnboardingStep,
  UpdateOnboardingDto,
  type OnboardingStateDto,
} from "@repo/wrapper/server";
import {
  ImageSize,
  getSafeSizedImageUrl,
} from "#@/components/game/util/getSizedImageUrl";
import {
  ONBOARDING_AUTO_FAVORITE_LIMIT,
  ONBOARDING_COMPACT_STEPS,
  ONBOARDING_WIDE_STEPS,
  ONBOARDING_PICK_LIMIT,
} from "../constants";
import type {
  OnboardingFocusMode,
  OnboardingGameInput,
  OnboardingLibraryStatus,
  OnboardingPick,
  OnboardingPickStatus,
  OnboardingStep,
} from "../types";

/** Every screen of the flow, in navigation order. */
export const ONBOARDING_STEP_ORDER: readonly OnboardingStep[] = [
  "welcome",
  "identity",
  "stores",
  "games",
  "preferences",
  "done",
];

const API_STEPS: Record<OnboardingStep, ApiOnboardingStep> = {
  welcome: ApiOnboardingStep.WELCOME,
  identity: ApiOnboardingStep.IDENTITY,
  stores: ApiOnboardingStep.STORES,
  games: ApiOnboardingStep.GAMES,
  preferences: ApiOnboardingStep.PREFERENCES,
  done: ApiOnboardingStep.DONE,
};

const PICK_STATUSES: readonly OnboardingPickStatus[] = [
  "playing",
  "finished",
  "planned",
];

/** Narrows an untrusted string (query string, storage) to a flow step. */
export function asOnboardingStep(value: unknown): OnboardingStep | null {
  return typeof value === "string" &&
    ONBOARDING_STEP_ORDER.includes(value as OnboardingStep)
    ? (value as OnboardingStep)
    : null;
}

/** Steps the progress counter includes; welcome and done are not counted. */
export function isCountedOnboardingStep(step: OnboardingStep): boolean {
  return (ONBOARDING_WIDE_STEPS as readonly string[]).includes(step);
}

export interface OnboardingStepProgress {
  /** 1-based counted step; null on welcome and done. */
  stepNumber: number | null;
  stepTotal: number;
}

/**
 * Counter of the top bar for the current layout. Compact folds visibility into
 * games and has three counted steps; preferences still shows as the last one
 * when the viewport turns compact mid-flow.
 */
export function getOnboardingStepProgress(
  step: OnboardingStep,
  isCompact: boolean,
): OnboardingStepProgress {
  const steps: readonly string[] = isCompact
    ? ONBOARDING_COMPACT_STEPS
    : ONBOARDING_WIDE_STEPS;
  const stepTotal = steps.length;

  if (step === "welcome" || step === "done") {
    return { stepNumber: null, stepTotal };
  }

  const index = steps.indexOf(step);

  return {
    stepNumber: index >= 0 ? index + 1 : stepTotal,
    stepTotal,
  };
}

function stepsOfLayout(isCompact: boolean): readonly OnboardingStep[] {
  return isCompact
    ? ["welcome", ...ONBOARDING_COMPACT_STEPS, "done"]
    : ["welcome", ...ONBOARDING_WIDE_STEPS, "done"];
}

/** Next screen in the layout, or null when this step finishes the flow. */
export function getNextOnboardingStep(
  step: OnboardingStep,
  isCompact: boolean,
): OnboardingStep | null {
  const steps = stepsOfLayout(isCompact);
  const index = steps.indexOf(step);

  if (index < 0) return null;

  const next = steps[index + 1];

  // `done` is reached by finishing, never by stepping forward.
  return next && next !== "done" ? next : null;
}

/** Previous screen in the layout, or null at the entrance. */
export function getPreviousOnboardingStep(
  step: OnboardingStep,
  isCompact: boolean,
): OnboardingStep | null {
  const steps = stepsOfLayout(isCompact);
  const index = steps.indexOf(step);

  return index > 0 ? steps[index - 1] : null;
}

export interface ResolveOnboardingStepInput {
  /** Raw `?step=` value: null when absent, any string when present. */
  requestedStep: string | null;
  isAuthenticated: boolean;
  /** The session read is still loading; nothing is known yet. */
  sessionPending: boolean;
  state: OnboardingStateDto | undefined;
}

/**
 * Which screen the URL/state resolves to.
 *
 * - An explicit `?step=` wins; unknown values and every step but welcome while
 *   signed out go to welcome.
 * - Without `?step=`, an in-progress flow resumes at the step the server saved.
 * - Completed, skipped, not started and signed-out visitors land on welcome;
 *   nothing is reset.
 */
export function resolveOnboardingStep({
  requestedStep,
  isAuthenticated,
  sessionPending,
  state,
}: ResolveOnboardingStepInput): OnboardingStep {
  if (requestedStep != null) {
    const requested = asOnboardingStep(requestedStep);

    if (!requested) return "welcome";
    if (requested !== "welcome" && !isAuthenticated) return "welcome";

    return requested;
  }

  if (sessionPending || !isAuthenticated || !state) return "welcome";

  if (state.status === OnboardingStatus.IN_PROGRESS) {
    return asOnboardingStep(state.step) ?? "welcome";
  }

  return "welcome";
}

/**
 * PATCH sent when a counted step opens. A completed row never changes status
 * again, so it is left alone.
 */
export function resolveStepEnterPatch(
  status: OnboardingStatus | undefined,
  step: OnboardingStep,
): UpdateOnboardingDto | null {
  if (!isCountedOnboardingStep(step)) return null;
  if (status === OnboardingStatus.COMPLETED) return null;

  return {
    status: UpdateOnboardingDto.status.IN_PROGRESS,
    step: API_STEPS[step],
  };
}

/** PATCH sent by skip. Never downgrades a completed row. */
export function resolveSkipPatch(
  status: OnboardingStatus | undefined,
): UpdateOnboardingDto | null {
  if (status === OnboardingStatus.COMPLETED) return null;

  return { status: UpdateOnboardingDto.status.SKIPPED };
}

/** Server-side focus modes mapped back to the flow's plain union. */
export function toLocalFocusModes(
  modes: readonly ApiOnboardingFocusMode[],
): OnboardingFocusMode[] {
  return modes.flatMap((mode) => {
    if (mode === ApiOnboardingFocusMode.TRACK) return ["track" as const];
    if (mode === ApiOnboardingFocusMode.BACKLOG) return ["backlog" as const];
    if (mode === ApiOnboardingFocusMode.COMMUNITY)
      return ["community" as const];
    return [];
  });
}

/* -------------------------------------------------------------------------- */
/*                                  Picks                                     */
/* -------------------------------------------------------------------------- */

function isPickStatus(value: unknown): value is OnboardingPickStatus {
  return PICK_STATUSES.includes(value as OnboardingPickStatus);
}

const LIBRARY_STATUSES: readonly OnboardingLibraryStatus[] = [
  ...PICK_STATUSES,
  "dropped",
  "ongoing",
];

function isLibraryStatus(value: unknown): value is OnboardingLibraryStatus {
  return LIBRARY_STATUSES.includes(value as OnboardingLibraryStatus);
}

/**
 * Covers and hero art of picks are shown at shelf and stage sizes; the search
 * API answers with `t_thumb`, which would be blurry there.
 */
function toPickCoverUrl(url: string | null | undefined): string | null {
  return getSafeSizedImageUrl(url ?? undefined, ImageSize.COVER_BIG_2X) ?? null;
}

function toPickHeroUrl(url: string | null | undefined): string | null {
  return (
    getSafeSizedImageUrl(url ?? undefined, ImageSize.SCREENSHOT_HUGE) ?? null
  );
}

/**
 * Tap rules of the games step: a tap on an unselected game adds it as
 * `finished` (the first one becomes the favourite), a tap on a selected game
 * removes it. The safety cap refuses new picks silently.
 *
 * A game already in the library starts from its own status and favourite, so
 * picking it never rewrites either; its unpick never deletes the entry.
 */
export function togglePickInList(
  picks: OnboardingPick[],
  game: OnboardingGameInput,
): OnboardingPick[] {
  if (picks.some((pick) => pick.gameId === game.id)) {
    return picks.filter((pick) => pick.gameId !== game.id);
  }

  if (picks.length >= ONBOARDING_PICK_LIMIT) return picks;

  const existing = game.existing ?? null;
  // A newly picked game enters as finished; an owned one keeps its status.
  // `dropped`/`ongoing` have no save-endpoint equivalent: the pick stays
  // unconfirmed until the user chooses one of the three statuses.
  const status =
    existing == null
      ? "finished"
      : isPickStatus(existing.status)
        ? existing.status
        : "planned";

  return [
    ...picks,
    {
      gameId: game.id,
      name: game.name,
      coverUrl: toPickCoverUrl(game.coverUrl),
      heroUrl: toPickHeroUrl(game.heroUrl),
      genres: game.genres ?? [],
      status,
      isFavorite: existing
        ? existing.isFavorite
        : picks.filter((pick) => pick.isFavorite).length <
          ONBOARDING_AUTO_FAVORITE_LIMIT,
      existing,
      isStatusConfirmed: existing ? isPickStatus(existing.status) : true,
    },
  ];
}

/**
 * Status/favourite change of one pick; unknown games are ignored. Choosing a
 * status also confirms a pick that started from a dropped/ongoing entry.
 */
export function updatePickInList(
  picks: OnboardingPick[],
  gameId: number,
  patch: Partial<Pick<OnboardingPick, "status" | "isFavorite">>,
): OnboardingPick[] {
  return picks.map((pick) =>
    pick.gameId === gameId
      ? {
          ...pick,
          ...patch,
          ...(patch.status ? { isStatusConfirmed: true } : {}),
        }
      : pick,
  );
}

export function removePickFromList(
  picks: OnboardingPick[],
  gameId: number,
): OnboardingPick[] {
  return picks.filter((pick) => pick.gameId !== gameId);
}

export interface OnboardingPicksSavePlan {
  /** Whether the request would change anything on the server. */
  hasChanges: boolean;
  /** New or edited picks; untouched and unconfirmed ones are left out. */
  picksToSave: OnboardingPick[];
  /** Games this flow created and the user removed afterwards. */
  removedGameIds: number[];
}

/**
 * Whether a pick would change the library. The baseline is what this flow
 * already saved for it, or else the entry the game had before it was picked,
 * so re-picking an owned game sends nothing and keeps its status/favourite.
 */
function isPickToSave(
  pick: OnboardingPick,
  savedById: Map<number, OnboardingPick>,
): boolean {
  if (pick.isStatusConfirmed === false) return false;

  const baseline = savedById.get(pick.gameId) ?? pick.existing ?? null;

  if (!baseline) return true;

  return (
    baseline.status !== pick.status || baseline.isFavorite !== pick.isFavorite
  );
}

/**
 * Diff between the draft and the last snapshot the server accepted. Only games
 * this flow created may be deleted: an entry that was already in the library is
 * never touched on unpick.
 */
export function planPicksSave(
  current: OnboardingPick[],
  saved: OnboardingPick[],
  createdGameIds: readonly number[] = [],
): OnboardingPicksSavePlan {
  const currentById = new Map(current.map((pick) => [pick.gameId, pick]));
  const savedById = new Map(saved.map((pick) => [pick.gameId, pick]));
  const created = new Set(createdGameIds);
  const picksToSave = current.filter((pick) => isPickToSave(pick, savedById));
  const removedGameIds = [...savedById.keys()].filter(
    (gameId) => !currentById.has(gameId) && created.has(gameId),
  );

  return {
    hasChanges: picksToSave.length > 0 || removedGameIds.length > 0,
    picksToSave,
    removedGameIds,
  };
}

/* -------------------------------------------------------------------------- */
/*                              Session draft                                 */
/* -------------------------------------------------------------------------- */

/** Fields the identity step typed; untouched fields fall back to the profile. */
export interface OnboardingDraftProfile {
  username?: string;
  bio?: string;
}

export interface OnboardingDraft {
  profile: OnboardingDraftProfile | null;
  picks: OnboardingPick[];
  /** null until the step changes them, so the server's answer still applies. */
  focusModes: OnboardingFocusMode[] | null;
  /** Snapshot of the picks the save endpoint accepted. */
  savedPicks: OnboardingPick[];
  /**
   * Games the save endpoint answered as created by this flow. Only these may be
   * deleted on unpick; everything else was already in the library.
   */
  createdGameIds: number[];
  /** Store types whose "import everything" was already started. */
  startedImports: string[];
}

export const EMPTY_ONBOARDING_DRAFT: OnboardingDraft = {
  profile: null,
  picks: [],
  focusModes: null,
  savedPicks: [],
  createdGameIds: [],
  startedImports: [],
};

const DRAFT_KEY_PREFIX = "gamenode:onboarding:draft:";

export function getOnboardingDraftKey(userId: string): string {
  return `${DRAFT_KEY_PREFIX}${userId}`;
}

function isStoredPick(value: unknown): value is OnboardingPick {
  if (!value || typeof value !== "object") return false;

  const pick = value as Partial<OnboardingPick>;
  const existing = pick.existing;

  if (
    existing != null &&
    (typeof existing !== "object" ||
      !isLibraryStatus(existing.status) ||
      typeof existing.isFavorite !== "boolean")
  ) {
    return false;
  }

  return (
    typeof pick.gameId === "number" &&
    typeof pick.name === "string" &&
    isPickStatus(pick.status) &&
    typeof pick.isFavorite === "boolean" &&
    (pick.isStatusConfirmed === undefined ||
      typeof pick.isStatusConfirmed === "boolean")
  );
}

function toStoredPicks(value: unknown): OnboardingPick[] {
  return Array.isArray(value) ? value.filter(isStoredPick) : [];
}

function toStoredNumbers(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter((item): item is number => typeof item === "number")
    : [];
}

function toStoredStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/**
 * Draft of one user. Anything unreadable (another app version, a full quota,
 * private mode without storage) degrades to the empty draft instead of
 * breaking the flow.
 */
export function readOnboardingDraft(userId: string): OnboardingDraft {
  if (typeof window === "undefined") return EMPTY_ONBOARDING_DRAFT;

  try {
    const raw = window.sessionStorage.getItem(getOnboardingDraftKey(userId));

    if (!raw) return EMPTY_ONBOARDING_DRAFT;

    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;

    return {
      profile:
        parsed.profile && typeof parsed.profile === "object"
          ? parsed.profile
          : null,
      picks: toStoredPicks(parsed.picks),
      focusModes: Array.isArray(parsed.focusModes)
        ? parsed.focusModes.filter(
            (mode): mode is OnboardingFocusMode =>
              mode === "track" || mode === "backlog" || mode === "community",
          )
        : null,
      savedPicks: toStoredPicks(parsed.savedPicks),
      createdGameIds: toStoredNumbers(parsed.createdGameIds),
      startedImports: toStoredStrings(parsed.startedImports),
    };
  } catch {
    return EMPTY_ONBOARDING_DRAFT;
  }
}

export function writeOnboardingDraft(
  userId: string,
  draft: OnboardingDraft,
): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      getOnboardingDraftKey(userId),
      JSON.stringify(draft),
    );
  } catch {
    // Storage can be full or blocked; the flow keeps working from memory.
  }
}

type OnboardingDraftListener = () => void;

export interface OnboardingDraftStore {
  subscribe: (listener: OnboardingDraftListener) => () => void;
  /** Stable snapshot until the draft changes; required by useSyncExternalStore. */
  getSnapshot: () => OnboardingDraft;
  update: (updater: (previous: OnboardingDraft) => OnboardingDraft) => void;
}

const draftStores = new Map<string, OnboardingDraftStore>();

/**
 * One store per user behind `useSyncExternalStore`, so a refresh restores the
 * draft without an effect writing state after mount. Reading is lazy: the
 * sessionStorage value is only parsed on the client's first snapshot.
 */
export function getOnboardingDraftStore(userId: string): OnboardingDraftStore {
  const existing = draftStores.get(userId);

  if (existing) return existing;

  const listeners = new Set<OnboardingDraftListener>();
  let snapshot: OnboardingDraft | null = null;

  const read = () => {
    if (!snapshot) snapshot = readOnboardingDraft(userId);

    return snapshot;
  };

  const store: OnboardingDraftStore = {
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: read,
    update: (updater) => {
      const next = updater(read());

      if (next === snapshot) return;

      snapshot = next;
      writeOnboardingDraft(userId, next);
      listeners.forEach((listener) => listener());
    },
  };

  draftStores.set(userId, store);

  return store;
}
