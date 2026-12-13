import type { OnboardingCompletionDto } from "@repo/wrapper/server";
import type { OnboardingPassportStat } from "../types";

/** Real values the celebration card may show; `null` means "not known yet". */
export interface DoneStatValues {
  totalGames?: number | null;
  hours?: number | null;
  achievements?: number | null;
}

export interface DoneStatLabels {
  games: string;
  hours: string;
  achievements: string;
}

/** Locale-aware integer, so 1420 reads as 1,420 (en) or 1.420 (pt-BR). */
export function formatDoneCount(value: number, language: string): string {
  return new Intl.NumberFormat(language || undefined, {
    maximumFractionDigits: 0,
  }).format(value);
}

/** Playtime label of the celebration card: `1,420h`. */
export function formatDoneHours(hours: number, language: string): string {
  return `${formatDoneCount(hours, language)}h`;
}

/**
 * Stats strip of the hero passport, in the frame's order. A stat the server
 * did not answer with is left out instead of rendered as zero.
 */
export function buildDoneStats(
  values: DoneStatValues,
  labels: DoneStatLabels,
  language: string,
): OnboardingPassportStat[] {
  const stats: OnboardingPassportStat[] = [];

  if (values.totalGames != null) {
    stats.push({
      label: labels.games,
      value: formatDoneCount(values.totalGames, language),
    });
  }

  if (values.hours != null) {
    stats.push({
      label: labels.hours,
      value: formatDoneHours(values.hours, language),
    });
  }

  if (values.achievements != null) {
    stats.push({
      label: labels.achievements,
      value: formatDoneCount(values.achievements, language),
    });
  }

  return stats;
}

export interface DoneMilestone {
  achievementId: string;
  unlocked: boolean;
  /** The completion that just granted it; drives the one-time celebration. */
  justUnlocked: boolean;
  expReward: number;
  requiredGames: number;
  totalGames: number;
  /** Games still missing when the milestone has not unlocked. */
  remaining: number;
  level: number;
  /** Level 2 or above reached with this completion. */
  levelUp: boolean;
}

/** What the done screen knows about the inaugural milestone, or null. */
export function getDoneMilestone(
  completion: OnboardingCompletionDto | null,
): DoneMilestone | null {
  if (!completion) return null;

  const { milestone, level, totalGames } = completion;

  return {
    achievementId: milestone.achievementId,
    unlocked: milestone.unlocked,
    justUnlocked: milestone.justUnlocked,
    expReward: milestone.expReward,
    requiredGames: milestone.requiredGames,
    totalGames,
    remaining: Math.max(0, milestone.requiredGames - totalGames),
    level: level.currentLevel,
    levelUp: milestone.justUnlocked && level.currentLevel > 1,
  };
}

/**
 * Whether the public profile may be linked: both public and followers-only
 * shelves are visible to someone else, a private one is not.
 */
export function isProfileShareable(
  visibility: string | null | undefined,
): boolean {
  return visibility === "public" || visibility === "followers";
}

/** Address as it reads in copy: `gamenode.app/name`, without the protocol. */
export function formatProfileAddress(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

/**
 * XP count-up of the one-time celebration: eased from 0 to `target` over
 * `durationMs`. The caller disables it under reduced motion.
 */
export function getXpCountValue(
  target: number,
  elapsedMs: number,
  durationMs = 900,
): number {
  if (target <= 0) return 0;
  if (durationMs <= 0 || elapsedMs >= durationMs) return target;

  const progress = Math.min(1, Math.max(0, elapsedMs / durationMs));
  const eased = 1 - Math.pow(1 - progress, 3);

  return Math.round(target * eased);
}
