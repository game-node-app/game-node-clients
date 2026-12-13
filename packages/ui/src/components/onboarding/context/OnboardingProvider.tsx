import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  CollectionsEntriesService,
  type OnboardingCompletionDto,
} from "@repo/wrapper/server";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useGames } from "#@/components/game/hooks/useGames";
import { useUserRecentGames } from "#@/components/game/hooks/useUserRecentGames";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import { useMediaQueryValue } from "#@/components/general/hooks/useMediaQueryValue";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { useAuthPath } from "#@/context/UIProvider";
import { useRouter } from "#@/util/link";
import { PROJECT_CONTEXT } from "#@/util/projectContext";
import { useCompleteOnboarding } from "../hooks/useCompleteOnboarding";
import { useOnboardingState } from "../hooks/useOnboardingState";
import { useSaveOnboardingGames } from "../hooks/useSaveOnboardingGames";
import { useUpdateOnboarding } from "../hooks/useUpdateOnboarding";
import type {
  OnboardingCover,
  OnboardingFocusMode,
  OnboardingGameInput,
  OnboardingPick,
  OnboardingStep,
} from "../types";
import {
  EMPTY_ONBOARDING_DRAFT,
  asOnboardingStep,
  getNextOnboardingStep,
  getOnboardingDraftStore,
  getOnboardingStepProgress,
  getPreviousOnboardingStep,
  planPicksSave,
  resolveOnboardingStep,
  resolveSkipPatch,
  resolveStepEnterPatch,
  toLocalFocusModes,
  togglePickInList,
  removePickFromList,
  updatePickInList,
  type OnboardingDraft,
} from "./onboardingDraft";

/** `md` of the app's Mantine theme, the same breakpoint the shell uses. */
const WIDE_VIEWPORT_QUERY = "(min-width: 62em)";

/** Where the flow lives in both apps; the auth redirect comes back here. */
const ONBOARDING_PATH = "/wizard/init";

const noopSubscribe = () => () => {};
const emptyDraftSnapshot = () => EMPTY_ONBOARDING_DRAFT;

export interface OnboardingPickPatch {
  status?: OnboardingPick["status"];
  isFavorite?: boolean;
}

export interface OnboardingProfilePreview {
  username: string;
  bio: string;
}

export interface OnboardingContextValue {
  // navigation; `?step=` is the source of truth, pushed as history so Back works
  step: OnboardingStep;
  isCompact: boolean;
  stepNumber: number | null;
  stepTotal: number;
  isAuthenticated: boolean;
  next(): void;
  back(): void;
  goTo(step: OnboardingStep): void;
  /** PATCHes `skipped` (never over a completed row) and leaves for Home. */
  skip(): void;
  // draft
  profilePreview: OnboardingProfilePreview;
  setProfilePreview(patch: Partial<OnboardingProfilePreview>): void;
  /** Object URL of an avatar chosen but not uploaded yet, for the previews. */
  avatarPreviewUrl: string | null;
  setAvatarPreviewUrl(url: string | null): void;
  picks: OnboardingPick[];
  togglePick(game: OnboardingGameInput): void;
  updatePick(gameId: number, patch: OnboardingPickPatch): void;
  removePick(gameId: number): void;
  /** Store types whose "import everything" this flow already started. */
  startedImports: string[];
  markImportsStarted(types: string[]): void;
  focusModes: OnboardingFocusMode[];
  toggleFocusMode(mode: OnboardingFocusMode): void;
  // server writes
  /** Rejects on failure; `finish()` already handles the rejection. */
  savePicks(): Promise<void>;
  isSavingPicks: boolean;
  finish(): Promise<void>;
  isFinishing: boolean;
  completion: OnboardingCompletionDto | null;
  // shared derived data
  heroImageUrl: string | null;
  covers: OnboardingCover[];
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

/**
 * Draft and navigation shared by every step of the "Living Shelf" flow.
 *
 * The current step lives in `?step=` (pushed so Back works); the server holds
 * the status and last step. Typed values, picks and focus modes live in a
 * sessionStorage draft keyed by user, so a refresh or a store OAuth round trip
 * loses nothing.
 */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const authPath = useAuthPath();
  const userId = useUserId();
  const { isPending: sessionPending } = authClient.useSession();
  const isAuthenticated = !!userId;

  const onboardingState = useOnboardingState();
  const updateOnboarding = useUpdateOnboarding();
  const saveGames = useSaveOnboardingGames();
  const completeOnboarding = useCompleteOnboarding();

  const profileQuery = useUserProfile(userId);

  const wideViewport = useMediaQueryValue(WIDE_VIEWPORT_QUERY, false);
  // The native app always uses the compact flow, even on a tablet.
  const isCompact = PROJECT_CONTEXT?.client === "mobile" || !wideViewport;

  /* ------------------------------- draft ------------------------------- */

  const draftStore = useMemo(
    () => (userId ? getOnboardingDraftStore(userId) : null),
    [userId],
  );
  const draft = useSyncExternalStore<OnboardingDraft>(
    draftStore ? draftStore.subscribe : noopSubscribe,
    draftStore ? draftStore.getSnapshot : emptyDraftSnapshot,
    emptyDraftSnapshot,
  );
  const updateDraft = (
    updater: (previous: OnboardingDraft) => OnboardingDraft,
  ) => draftStore?.update(updater);

  const picks = draft.picks;
  const serverFocusModes = useMemo(
    () => toLocalFocusModes(onboardingState.data?.focusModes ?? []),
    [onboardingState.data?.focusModes],
  );
  const focusModes = draft.focusModes ?? serverFocusModes;
  const profilePreview: OnboardingProfilePreview = {
    username: draft.profile?.username ?? profileQuery.data?.username ?? "",
    bio: draft.profile?.bio ?? profileQuery.data?.bio ?? "",
  };

  /* ------------------------------- step -------------------------------- */

  const requestedStep = router.query.get("step");
  const step = resolveOnboardingStep({
    requestedStep,
    isAuthenticated,
    sessionPending,
    state: onboardingState.data,
  });
  const { stepNumber, stepTotal } = getOnboardingStepProgress(step, isCompact);

  // Web keeps the internal route (Next adds the locale); the mobile router
  // strips the first path segment from `pathname`, so it reads `asPath` and
  // pushes absolutely instead.
  const currentPath =
    PROJECT_CONTEXT?.client === "mobile"
      ? router.asPath?.split("?")[0] || ONBOARDING_PATH
      : router.pathname || ONBOARDING_PATH;

  const goTo = (target: OnboardingStep) => {
    if (target === step) return;

    // `?step=` is pushed so the browser (and Android's back button) walks the
    // flow backwards instead of leaving it.
    void router.push(`${currentPath}?step=${target}`, { absolute: true });
  };

  // Steps visited in this session, so back() never leaves the flow while a
  // previous screen exists in the history.
  const stepStack = useRef<OnboardingStep[]>([]);
  useEffect(() => {
    const stack = stepStack.current;
    const index = stack.lastIndexOf(step);

    if (index === -1) stack.push(step);
    else stack.length = index + 1;
  }, [step]);

  const back = () => {
    if (stepStack.current.length > 1) {
      router.back();
      return;
    }

    const previous = getPreviousOnboardingStep(step, isCompact);

    if (previous) goTo(previous);
  };

  /* ------------------------------ writes ------------------------------- */

  const [completion, setCompletion] = useState<OnboardingCompletionDto | null>(
    null,
  );
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [isSavingPicks, setIsSavingPicks] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);

  const savePicks = async () => {
    if (!userId) return;

    const plan = planPicksSave(picks, draft.savedPicks, draft.createdGameIds);

    if (!plan.hasChanges) return;

    setIsSavingPicks(true);

    try {
      let createdGameIds = draft.createdGameIds;

      // Only new or edited picks are sent: a game that was already in the
      // library keeps its status and favourite until the user changes them.
      if (plan.picksToSave.length > 0) {
        const result = await saveGames.mutateAsync(plan.picksToSave);
        createdGameIds = [
          ...new Set([...createdGameIds, ...result.createdGameIds]),
        ];
      }

      // The save endpoint is idempotent but has no delete: entries this flow
      // created and the user removed afterwards are deleted one by one. An
      // entry that was already in the library is never deleted.
      const failedRemovals: OnboardingPick[] = [];

      await Promise.all(
        plan.removedGameIds.map(async (gameId) => {
          try {
            const entry =
              await CollectionsEntriesService.collectionsEntriesControllerFindOwnEntryByGameIdV1(
                gameId,
              );

            if (entry?.id) {
              await CollectionsEntriesService.collectionsEntriesControllerDeleteOwnEntryV1(
                entry.id,
              );
            }
          } catch (error) {
            console.error(error);

            // Keep it in the saved snapshot so the next save retries it.
            const previous = draft.savedPicks.find(
              (pick) => pick.gameId === gameId,
            );

            if (previous) failedRemovals.push(previous);
          }
        }),
      );

      updateDraft((previous) => ({
        ...previous,
        // An unconfirmed pick (a dropped/ongoing entry the user has not
        // restated yet) is not on the server as a pick, so it must not enter
        // the snapshot: confirming it later has to send it.
        savedPicks: [
          ...picks.filter((pick) => pick.isStatusConfirmed !== false),
          ...failedRemovals,
        ],
        createdGameIds,
      }));
    } finally {
      setIsSavingPicks(false);
    }
  };

  const finish = async () => {
    if (isFinishing) return;

    setIsFinishing(true);

    try {
      await savePicks();

      const result = await completeOnboarding.mutateAsync(focusModes);

      setCompletion(result);
      goTo("done");
    } catch {
      // The mutations already surfaced the error; the step stays retryable.
    } finally {
      setIsFinishing(false);
    }
  };

  const next = () => {
    if (step === "welcome") {
      if (!isAuthenticated) {
        // Both apps serve the flow at the same path, and the note in the
        // mobile router wrapper strips the first segment from `pathname`, so
        // the return target is the fixed route instead of the current one.
        void router.push(
          `${authPath}?redirectTo=${encodeURIComponent(ONBOARDING_PATH)}`,
          { absolute: true },
        );
        return;
      }

      goTo("identity");
      return;
    }

    if (step === "done") return;

    const following = getNextOnboardingStep(step, isCompact);

    if (following) goTo(following);
    else void finish();
  };

  const skip = () => {
    if (isAuthenticated) {
      const patch = resolveSkipPatch(onboardingState.data?.status);

      if (patch) updateOnboarding.mutate(patch);
    }

    void router.push("/home", { absolute: true });
  };

  /* --------------------------- draft writers --------------------------- */

  const setProfilePreview = (patch: Partial<OnboardingProfilePreview>) => {
    updateDraft((previous) => ({
      ...previous,
      profile: { ...(previous.profile ?? {}), ...patch },
    }));
  };

  const togglePick = (game: OnboardingGameInput) => {
    updateDraft((previous) => ({
      ...previous,
      picks: togglePickInList(previous.picks, game),
    }));
  };

  const updatePick = (gameId: number, patch: OnboardingPickPatch) => {
    updateDraft((previous) => ({
      ...previous,
      picks: updatePickInList(previous.picks, gameId, patch),
    }));
  };

  const removePick = (gameId: number) => {
    updateDraft((previous) => ({
      ...previous,
      picks: removePickFromList(previous.picks, gameId),
    }));
  };

  const markImportsStarted = (types: string[]) => {
    updateDraft((previous) => ({
      ...previous,
      startedImports: [...new Set([...previous.startedImports, ...types])],
    }));
  };

  const toggleFocusMode = (mode: OnboardingFocusMode) => {
    updateDraft((previous) => {
      const current = previous.focusModes ?? serverFocusModes;

      return {
        ...previous,
        focusModes: current.includes(mode)
          ? current.filter((value) => value !== mode)
          : [...current, mode],
      };
    });
  };

  /* --------------------------- step effects ---------------------------- */

  // Sign-out (or a deep link) to a step other than welcome goes to welcome.
  const isNormalizingDeepLink = useRef(false);
  useEffect(() => {
    if (sessionPending || isAuthenticated || isNormalizingDeepLink.current) {
      return;
    }
    if (requestedStep == null) return;

    const requested = asOnboardingStep(requestedStep);

    if (requested === "welcome") return;

    isNormalizingDeepLink.current = true;
    void router
      .push(`${currentPath}?step=welcome`, { replace: true, absolute: true })
      .finally(() => {
        isNormalizingDeepLink.current = false;
      });
  }, [requestedStep, sessionPending, isAuthenticated, router, currentPath]);

  // An entry without `?step=` shows the last step the server knows, which moves
  // on with the flow: stamp it so Back returns to what was on screen. Ionic
  // keeps the page mounted after leaving it, hence the path check.
  const hasOnboardingState = !!onboardingState.data;
  const stampedStep = useRef(false);
  useEffect(() => {
    if (requestedStep != null) {
      stampedStep.current = false;
      return;
    }
    if (currentPath !== ONBOARDING_PATH || stampedStep.current) return;
    if (!isAuthenticated || !hasOnboardingState) return;

    stampedStep.current = true;
    void router.push(`${currentPath}?step=${step}`, {
      replace: true,
      absolute: true,
    });
  }, [
    requestedStep,
    isAuthenticated,
    hasOnboardingState,
    step,
    router,
    currentPath,
  ]);

  // Entering a counted step marks the flow in progress, without blocking the
  // navigation on the request.
  const lastEnteredStep = useRef<OnboardingStep | null>(null);
  const patchOnboarding = updateOnboarding.mutate;
  const status = onboardingState.data?.status;
  useEffect(() => {
    if (!isAuthenticated || sessionPending || !status) return;

    const patch = resolveStepEnterPatch(status, step);

    if (!patch || lastEnteredStep.current === step) return;

    lastEnteredStep.current = step;
    patchOnboarding(patch);
  }, [step, isAuthenticated, sessionPending, status, patchOnboarding]);

  // `done` needs the completion the done screen renders. Re-entering it (a
  // refresh, a deep link) asks the idempotent endpoint again.
  const completionRequested = useRef(false);
  const completeOnboardingAsync = completeOnboarding.mutate;
  useEffect(() => {
    if (step !== "done" || completion || !isAuthenticated) return;
    if (completionRequested.current) return;

    completionRequested.current = true;
    completeOnboardingAsync(focusModes, {
      onSuccess: (result) => setCompletion(result),
      onError: () => {
        completionRequested.current = false;
      },
    });
  }, [step, completion, isAuthenticated, completeOnboardingAsync, focusModes]);

  /* ------------------------------ shared data -------------------------- */

  const recentGamesQuery = useUserRecentGames(userId ?? "", 0, 12);
  const recentGames = recentGamesQuery.data;

  // The welcome screen has no picks yet: its atmosphere comes from a real
  // trending game, never from an invented one.
  const hasPicks = picks.length > 0;
  const trendingQuery = useTrendingGames(
    { limit: 6, offset: 0 },
    { enabled: !hasPicks },
  );
  const trendingGameIds = trendingQuery.data?.items.flatMap(({ sourceId }) =>
    typeof sourceId === "number" ? [sourceId] : [],
  );
  const trendingGamesQuery = useGames(
    { gameIds: trendingGameIds, relations: { cover: true, artworks: true } },
    false,
    "off",
  );

  const covers = useMemo<OnboardingCover[]>(() => {
    const result: OnboardingCover[] = [];
    const seen = new Set<number>();
    const orderedPicks = [...picks].sort(
      (left, right) => Number(right.isFavorite) - Number(left.isFavorite),
    );

    for (const pick of orderedPicks) {
      const url = pick.coverUrl ?? pick.heroUrl;

      if (!url || seen.has(pick.gameId)) continue;

      seen.add(pick.gameId);
      result.push({ id: pick.gameId, url, name: pick.name });
    }

    for (const game of recentGames ?? []) {
      const gameId = game.id;
      const url = getCoverUrl(game);

      if (typeof gameId !== "number" || !url || seen.has(gameId)) continue;

      seen.add(gameId);
      result.push({ id: gameId, url, name: game.name ?? "" });
    }

    return result;
  }, [picks, recentGames]);

  const heroImageUrl = useMemo<string | null>(() => {
    const heroPick = picks.find((pick) => pick.isFavorite) ?? picks[0];
    const pickArt = heroPick?.heroUrl ?? heroPick?.coverUrl;

    if (pickArt) return pickArt;

    const trendingGame = trendingGamesQuery.data?.[0];

    return (
      trendingGame?.artworks?.[0]?.url ?? getCoverUrl(trendingGame) ?? null
    );
  }, [picks, trendingGamesQuery.data]);

  const value: OnboardingContextValue = {
    step,
    isCompact,
    stepNumber,
    stepTotal,
    isAuthenticated,
    next,
    back,
    goTo,
    skip,
    profilePreview,
    setProfilePreview,
    avatarPreviewUrl,
    setAvatarPreviewUrl,
    picks,
    togglePick,
    updatePick,
    removePick,
    startedImports: draft.startedImports,
    markImportsStarted,
    focusModes,
    toggleFocusMode,
    savePicks,
    isSavingPicks,
    finish,
    isFinishing,
    completion,
    heroImageUrl,
    covers,
  };

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

/** Draft, navigation and results of the onboarding flow. */
export function useOnboarding(): OnboardingContextValue {
  const context = useContext(OnboardingContext);

  if (!context) {
    throw new Error("useOnboarding must be used inside an OnboardingProvider.");
  }

  return context;
}
