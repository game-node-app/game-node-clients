const DAY_MS = 24 * 60 * 60 * 1000;

/** The server's `USERNAME_COOLDOWN_MS`: a changed @ is locked for 30 days. */
export const USERNAME_COOLDOWN_MS = 30 * DAY_MS;
/** The server's `USERNAME_COOLDOWN_GRACE_MS`: changes in the first week are free. */
export const USERNAME_COOLDOWN_GRACE_MS = 7 * DAY_MS;

/** The fields of a profile the username cooldown depends on. */
export interface UsernameCooldownProfile {
  createdAt: string;
  usernameLastUpdatedAt: string | null;
}

function toTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/**
 * Date from which the username can be changed again, or null when it can be
 * changed now.
 *
 * Mirrors `ProfileService.update` on the server: a change made in the first
 * seven days after the profile was created neither checks nor starts the
 * 30 day cooldown, and a change made after that week locks the @ for 30 days.
 */
export function getUsernameCooldownEnd(
  profile: UsernameCooldownProfile | null | undefined,
  now: Date | number = Date.now(),
): Date | null {
  if (!profile) return null;

  const nowMs = typeof now === "number" ? now : now.getTime();
  const createdAt = toTime(profile.createdAt);
  const graceEnd =
    createdAt == null ? null : createdAt + USERNAME_COOLDOWN_GRACE_MS;
  if (graceEnd == null) return null;

  // Still inside the first week: no change is locked yet.
  if (nowMs < graceEnd) return null;

  const lastUpdatedAt = toTime(profile.usernameLastUpdatedAt);
  if (lastUpdatedAt == null) return null;

  const cooldownEnd = lastUpdatedAt + USERNAME_COOLDOWN_MS;
  return cooldownEnd > nowMs ? new Date(cooldownEnd) : null;
}
