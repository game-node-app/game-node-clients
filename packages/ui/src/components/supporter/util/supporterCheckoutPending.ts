import type { SupporterInterval } from "../types";

/**
 * Remembers the checkout that sent the user to Stripe so the return can report
 * which interval was purchased, even when the return has no Stripe query
 * result (for example when the app is resumed on native).
 */
export const PENDING_CHECKOUT_STORAGE_KEY =
  "gamenode-supporter-pending-checkout";

export const PENDING_CHECKOUT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

type PendingCheckout = {
  userId: string;
  interval: SupporterInterval;
  startedAt: number;
};

function removePendingCheckout(): void {
  try {
    localStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY);
  } catch {
    // Storage may be blocked; analytics must never break checkout.
  }
}

/** Best effort: a new checkout replaces any previous record. */
export function rememberPendingCheckout(
  userId: string,
  interval: SupporterInterval,
): void {
  const record: PendingCheckout = { userId, interval, startedAt: Date.now() };
  try {
    localStorage.setItem(PENDING_CHECKOUT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage may be blocked; analytics must never break checkout.
  }
}

/**
 * Reads and removes the pending checkout for this user. Returns the interval
 * only for a fresh, well-formed record that belongs to the user.
 */
export function consumePendingCheckout(
  userId: string,
): SupporterInterval | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw == null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    removePendingCheckout();
    return null;
  }

  if (!parsed || typeof parsed !== "object") {
    removePendingCheckout();
    return null;
  }

  const {
    userId: recordUserId,
    interval,
    startedAt,
  } = parsed as Partial<PendingCheckout>;
  if (
    typeof recordUserId !== "string" ||
    (interval !== "monthly" && interval !== "yearly") ||
    typeof startedAt !== "number" ||
    !Number.isFinite(startedAt) ||
    recordUserId !== userId ||
    Date.now() - startedAt > PENDING_CHECKOUT_MAX_AGE_MS
  ) {
    removePendingCheckout();
    return null;
  }

  removePendingCheckout();
  return interval;
}
