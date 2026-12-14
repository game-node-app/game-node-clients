import {
  AUTH_PROVIDERS,
  type AuthProvider,
} from "#@/components/auth/sign-in/ProviderButton";

/**
 * Records the provider chosen on the sign-in screen until the new session arrives.
 * Web leaves the page for the OAuth flow, so the completion is read from the session on return.
 */
export const PENDING_SIGN_IN_STORAGE_KEY = "gamenode-auth-pending-sign-in";
export const PENDING_SIGN_IN_TTL_MS = 30 * 60 * 1000;

export interface PendingSignIn {
  method: AuthProvider;
  startedAt: number;
}

/** Best-effort: a failed write only costs the sign-in event, never the sign-in. */
export function rememberPendingSignIn(
  method: AuthProvider,
  now: number = Date.now(),
): void {
  if (typeof window === "undefined") return;
  try {
    const record: PendingSignIn = { method, startedAt: now };
    window.localStorage.setItem(
      PENDING_SIGN_IN_STORAGE_KEY,
      JSON.stringify(record),
    );
  } catch {
    // Storage can be blocked (private mode, cookies off); sign-in still works.
  }
}

/** Reads and removes the pending sign-in, or returns null when missing or invalid. */
export function takePendingSignIn(
  now: number = Date.now(),
): PendingSignIn | null {
  if (typeof window === "undefined") return null;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(PENDING_SIGN_IN_STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    window.localStorage.removeItem(PENDING_SIGN_IN_STORAGE_KEY);
  } catch {
    // Already read; a failure to clear must not block the event.
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const { method, startedAt } = parsed as {
    method?: unknown;
    startedAt?: unknown;
  };
  if (
    typeof method !== "string" ||
    !(AUTH_PROVIDERS as readonly string[]).includes(method) ||
    typeof startedAt !== "number" ||
    !Number.isFinite(startedAt) ||
    now - startedAt > PENDING_SIGN_IN_TTL_MS
  ) {
    return null;
  }
  return { method: method as AuthProvider, startedAt };
}
