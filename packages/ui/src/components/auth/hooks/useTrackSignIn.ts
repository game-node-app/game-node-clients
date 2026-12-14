import { useEffect, useRef } from "react";
import { authClient } from "#@/components/auth/authClient";
import { takePendingSignIn } from "#@/components/auth/pendingSignIn";
import { trackEvent } from "#@/util/analytics";

const NEW_ACCOUNT_WINDOW_MS = 60 * 1000;

function parseServerTimestamp(value: unknown): number | null {
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? null : time;
  }
  if (typeof value === "string") {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
  }
  return null;
}

/** Both timestamps come from the server; an invalid date falls back to signed-in. */
function wasCreatedBySignIn(
  userCreatedAt: unknown,
  sessionCreatedAt: unknown,
): boolean {
  const userTime = parseServerTimestamp(userCreatedAt);
  const sessionTime = parseServerTimestamp(sessionCreatedAt);
  if (userTime === null || sessionTime === null) return false;
  const elapsed = sessionTime - userTime;
  return elapsed >= 0 && elapsed < NEW_ACCOUNT_WINDOW_MS;
}

/** Emits one sign-in event per pending sign-in once its new session settles. */
export function useTrackSignIn(): void {
  const { data: session, isPending } = authClient.useSession();
  const lastSessionId = useRef<string | null>(null);
  const settledSessionId =
    !isPending && session?.session?.id ? session.session.id : null;
  const sessionCreatedAt = session?.session?.createdAt;
  const userCreatedAt = session?.user?.createdAt;

  useEffect(() => {
    if (!settledSessionId || settledSessionId === lastSessionId.current) return;
    lastSessionId.current = settledSessionId;
    const pending = takePendingSignIn();
    if (!pending) return;
    const createdBySignIn = wasCreatedBySignIn(userCreatedAt, sessionCreatedAt);
    trackEvent(createdBySignIn ? "user_signed_up" : "user_signed_in", {
      method: pending.method,
    });
  }, [settledSessionId, sessionCreatedAt, userCreatedAt]);
}
