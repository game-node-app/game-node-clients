import { OwnUserConnectionDto, UserConnectionDto } from "@repo/wrapper/server";

/**
 * Outcomes in which the server says the sync failed and nothing was imported.
 */
export function isConnectionSyncFailureOutcome(
  outcome: OwnUserConnectionDto.lastSyncOutcome | undefined,
): boolean {
  return (
    outcome === OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE ||
    outcome === OwnUserConnectionDto.lastSyncOutcome.THROTTLED ||
    outcome === OwnUserConnectionDto.lastSyncOutcome.INCOMPLETE ||
    outcome === OwnUserConnectionDto.lastSyncOutcome.FAILED ||
    outcome === OwnUserConnectionDto.lastSyncOutcome.REAUTH_REQUIRED
  );
}

/**
 * Whether the connection has to be authenticated again before it can sync.
 * The server reports it either as the auth status or as the last sync outcome.
 */
export function isConnectionReauthRequired(
  connection: OwnUserConnectionDto | null | undefined,
): boolean {
  return (
    connection?.authStatus ===
      OwnUserConnectionDto.authStatus.REAUTH_REQUIRED ||
    connection?.lastSyncOutcome ===
      OwnUserConnectionDto.lastSyncOutcome.REAUTH_REQUIRED
  );
}

/**
 * Whether the last sync failed in a way a retry can fix. A connection that
 * needs a new login is excluded: retrying would fail again until it reconnects.
 */
export function isConnectionSyncFailed(
  connection: OwnUserConnectionDto | null | undefined,
): boolean {
  return Boolean(
    connection &&
      !isConnectionReauthRequired(connection) &&
      isConnectionSyncFailureOutcome(connection.lastSyncOutcome),
  );
}

/**
 * Translation key explaining why a sync failed, by store and outcome.
 */
export function getConnectionSyncFailureMessageKey(
  type: UserConnectionDto.type,
  outcome: OwnUserConnectionDto.lastSyncOutcome | undefined,
) {
  if (
    type === UserConnectionDto.type.STEAM &&
    outcome === OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE
  ) {
    return "onboarding.stores.syncFailed.steamPrivate" as const;
  }
  if (outcome === OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE) {
    return "onboarding.stores.syncFailed.unavailable" as const;
  }
  if (outcome === OwnUserConnectionDto.lastSyncOutcome.THROTTLED) {
    return "onboarding.stores.syncFailed.throttled" as const;
  }

  return "onboarding.stores.syncFailed.generic" as const;
}
