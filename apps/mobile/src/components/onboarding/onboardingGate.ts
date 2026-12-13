import { OnboardingStatus } from "@repo/wrapper/server";

/** Where the "Living Shelf" flow lives in both apps. */
export const ONBOARDING_PATH = "/wizard/init";

/** Device-session key of the users the gate already took to onboarding. */
const GATE_STORAGE_KEY = "gamenode:onboarding-gate";

/** Fallback when sessionStorage is unavailable (private mode, quota). */
const redirectedThisSession = new Set<string>();

function readRedirectedUsers(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.sessionStorage.getItem(GATE_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];

    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

/** Whether this device session already sent the user to onboarding once. */
export function hasOnboardingGateRedirected(userId: string): boolean {
  return (
    redirectedThisSession.has(userId) || readRedirectedUsers().includes(userId)
  );
}

export function markOnboardingGateRedirected(userId: string): void {
  redirectedThisSession.add(userId);

  if (typeof window === "undefined") return;

  try {
    const users = new Set(readRedirectedUsers());

    users.add(userId);
    window.sessionStorage.setItem(GATE_STORAGE_KEY, JSON.stringify([...users]));
  } catch {
    // The in-memory set still keeps the gate from firing twice.
  }
}

/** Screens where the gate must not move the user anywhere. */
export function isOnboardingGateBlockedPath(path: string): boolean {
  const pathname = path.split("?")[0] ?? "";

  return pathname.endsWith(ONBOARDING_PATH) || pathname.endsWith("/auth");
}

export interface OnboardingGateConditions {
  sessionPending: boolean;
  userId: string | undefined;
  status: OnboardingStatus | undefined;
  stateLoading: boolean;
  stateFailed: boolean;
  path: string;
  alreadyRedirected: boolean;
}

/**
 * The gate only takes a signed-in user with a `not_started` row to onboarding,
 * once per device session. In progress, skipped and completed users are never
 * moved, and a failed state request never blocks the app.
 */
export function shouldOpenOnboarding({
  sessionPending,
  userId,
  status,
  stateLoading,
  stateFailed,
  path,
  alreadyRedirected,
}: OnboardingGateConditions): boolean {
  if (sessionPending || !userId) return false;
  if (stateLoading || stateFailed) return false;
  if (status !== OnboardingStatus.NOT_STARTED) return false;
  if (alreadyRedirected) return false;

  return !isOnboardingGateBlockedPath(path);
}
