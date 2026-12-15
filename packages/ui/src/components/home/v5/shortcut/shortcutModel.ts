/** Onboarding statuses whose flow can still be resumed from the Home card. */
export const HOME_V5_SHORTCUT_RESUMABLE_STATUSES = [
  "not_started",
  "in_progress",
  "skipped",
] as const;

/** Relative threshold of the next tier for the "almost there" shortcut. */
export const HOME_V5_SHORTCUT_NEAR_THRESHOLD = 0.9;

export const HOME_V5_SHORTCUT_ONBOARDING_STEPS = [
  "welcome",
  "identity",
  "stores",
  "games",
  "preferences",
  "done",
] as const;

export type HomeV5ShortcutOnboardingStep =
  (typeof HOME_V5_SHORTCUT_ONBOARDING_STEPS)[number];

export type HomeV5ShortcutIcon = "trophy" | "user" | "download";

export type HomeV5ShortcutModel =
  | {
      kind: "onboarding";
      step: HomeV5ShortcutOnboardingStep;
      icon: "user";
      href: "/wizard/init";
      /** `/wizard/init` is a full-screen route, outside the mobile tab prefix. */
      absolute: true;
    }
  | {
      kind: "import";
      count: number;
      icon: "download";
      href: "/importer";
      absolute: false;
    }
  | {
      kind: "achievement";
      achievementId: string;
      name: string;
      value: number;
      nextThreshold: number;
      metric: string | null;
      icon: "trophy";
      href: string;
      absolute: false;
    };

export interface HomeV5ShortcutOnboardingInput {
  status: string;
  step: string;
}

export interface HomeV5ShortcutNearAchievement {
  achievementId: string;
  name: string;
  value: number;
  nextThreshold: number;
  metric?: string | null;
}

export interface ResolveHomeV5ShortcutInput {
  userId?: string | null;
  onboarding?: HomeV5ShortcutOnboardingInput | null;
  /** `isResumeCardDismissed(userId)`; `undefined` counts as not dismissed. */
  resumeCardDismissed?: boolean;
  /** Sum of `unprocessedCount` across the user's connections. */
  unprocessedGames?: number | null;
  nearAchievement?: HomeV5ShortcutNearAchievement | null;
}

export function isHomeV5OnboardingResumable(
  status: string | null | undefined,
): boolean {
  return (
    status != null &&
    (HOME_V5_SHORTCUT_RESUMABLE_STATUSES as readonly string[]).includes(status)
  );
}

export function normalizeHomeV5OnboardingStep(
  step: string | null | undefined,
): HomeV5ShortcutOnboardingStep {
  return step &&
    (HOME_V5_SHORTCUT_ONBOARDING_STEPS as readonly string[]).includes(step)
    ? (step as HomeV5ShortcutOnboardingStep)
    : "identity";
}

/**
 * Games waiting to be imported across every connection of the user (`null` /
 * `undefined` entries and non-positive counts are ignored).
 */
export function getHomeV5UnprocessedGamesCount(
  connections:
    | readonly { unprocessedCount?: number | null }[]
    | null
    | undefined,
): number {
  return (connections ?? []).reduce((total, connection) => {
    const count = connection.unprocessedCount ?? 0;
    if (!Number.isFinite(count) || count <= 0) return total;
    return total + Math.trunc(count);
  }, 0);
}

export interface HomeV5AchievementProgressLike {
  achievementId: string;
  value: number;
  nextThreshold: number | null;
}

/**
 * The single shortcut, in priority order: resume onboarding → store with games
 * waiting to be imported → achievement at 90%+ of its next tier. Returns null
 * when nothing qualifies (and for visitors: the shortcut is signed-in only).
 */
export function resolveHomeV5Shortcut({
  userId,
  onboarding,
  resumeCardDismissed = false,
  unprocessedGames,
  nearAchievement,
}: ResolveHomeV5ShortcutInput): HomeV5ShortcutModel | null {
  if (!userId) return null;

  if (
    onboarding &&
    isHomeV5OnboardingResumable(onboarding.status) &&
    !resumeCardDismissed
  ) {
    return {
      kind: "onboarding",
      step: normalizeHomeV5OnboardingStep(onboarding.step),
      icon: "user",
      href: "/wizard/init",
      absolute: true,
    };
  }

  const waiting = Number.isFinite(unprocessedGames)
    ? Math.max(0, Math.trunc(unprocessedGames as number))
    : 0;
  if (waiting > 0) {
    return {
      kind: "import",
      count: waiting,
      icon: "download",
      href: "/importer",
      absolute: false,
    };
  }

  if (nearAchievement) {
    return {
      kind: "achievement",
      achievementId: nearAchievement.achievementId,
      name: nearAchievement.name,
      value: nearAchievement.value,
      nextThreshold: nearAchievement.nextThreshold,
      metric: nearAchievement.metric ?? null,
      icon: "trophy",
      href: `/achievements/${userId}`,
      absolute: false,
    };
  }

  return null;
}

/**
 * An achievement qualifies when it has a positive progress value strictly below
 * its next tier threshold and reaches 90% of it (`value / nextThreshold >=
 * 0.9`). Completed tiers (value >= threshold) and missing thresholds do not.
 */
export function isHomeV5NearAchievement(
  progress: HomeV5AchievementProgressLike,
  minRatio: number = HOME_V5_SHORTCUT_NEAR_THRESHOLD,
): boolean {
  const { value, nextThreshold } = progress;
  if (
    nextThreshold == null ||
    !Number.isFinite(nextThreshold) ||
    nextThreshold <= 0
  ) {
    return false;
  }
  if (!Number.isFinite(value) || value <= 0 || value >= nextThreshold) {
    return false;
  }

  return value / nextThreshold >= minRatio;
}

/**
 * Picks the qualifying achievement closest to its next tier. Ties keep the
 * first entry. `isDisplayable` filters out entries whose catalogue name is
 * missing (hidden/secret achievements) before picking.
 */
export function pickHomeV5NearAchievement<
  T extends HomeV5AchievementProgressLike,
>(
  progress: readonly T[] | null | undefined,
  isDisplayable?: (achievementId: string) => boolean,
): T | null {
  let best: { item: T; ratio: number } | null = null;

  for (const item of progress ?? []) {
    if (!isHomeV5NearAchievement(item)) continue;
    if (isDisplayable && !isDisplayable(item.achievementId)) continue;

    const ratio = item.value / (item.nextThreshold as number);
    if (!best || ratio > best.ratio) {
      best = { item, ratio };
    }
  }

  return best?.item ?? null;
}
