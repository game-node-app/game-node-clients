import {
  OwnUserConnectionDto,
  UserConnectionDto,
  UserPlaytime,
} from "@repo/wrapper/server";
import {
  isConnectionReauthRequired,
  isConnectionSyncFailed,
} from "#@/components/connections/util/connectionSyncState";

/** Suggestion of status only appears for sessions this recent. */
export const HOME_V5_STATUS_SUGGESTION_WINDOW_DAYS = 7;

/**
 * Playtime sources that belong to a syncable store, mapped to their connection
 * type. `nwii`, `nwiiu`, `battlenet` and `emulator` are not here: they have no
 * store to sync from. `nswitch` is the Nintendo connection.
 */
export const HOME_V5_SOURCE_CONNECTION: Partial<
  Record<UserPlaytime.source, UserConnectionDto.type>
> = {
  [UserPlaytime.source.STEAM]: UserConnectionDto.type.STEAM,
  [UserPlaytime.source.PSN]: UserConnectionDto.type.PSN,
  [UserPlaytime.source.XBOX]: UserConnectionDto.type.XBOX,
  [UserPlaytime.source.EPICGAMES]: UserConnectionDto.type.EPICGAMES,
  [UserPlaytime.source.GOG]: UserConnectionDto.type.GOG,
  [UserPlaytime.source.NSWITCH]: UserConnectionDto.type.NINTENDO,
  [UserPlaytime.source.RETROACHIEVEMENTS]:
    UserConnectionDto.type.RETROACHIEVEMENTS,
};

export type HomeV5SyncConnection = Pick<
  OwnUserConnectionDto,
  | "type"
  | "isPlaytimeImportViable"
  | "authStatus"
  | "lastSyncOutcome"
  | "lastSyncedAt"
>;

/**
 * The seven states of "Home v4 / Sincronização", only one at a time, in the
 * annotated priority: no store, reconnect, failed, status suggestion, syncing,
 * up to date, manual hours. `none` covers a missing/loading/error read and a
 * game with no source to talk about (nothing is drawn then).
 */
export type HomeV5SyncState =
  | { kind: "none" }
  | { kind: "noStore" }
  | {
      kind: "reauth";
      store: UserConnectionDto.type;
      lastSyncedAt: string | null;
    }
  | {
      kind: "failed";
      store: UserConnectionDto.type;
      outcome: OwnUserConnectionDto.lastSyncOutcome | undefined;
    }
  | {
      kind: "suggestion";
      store: UserConnectionDto.type;
      status: "planned" | "dropped";
      hours: number;
    }
  | { kind: "syncing"; store: UserConnectionDto.type }
  | {
      kind: "upToDate";
      store: UserConnectionDto.type;
      lastSyncedAt: string;
    }
  | { kind: "manual" };

export interface ResolveHomeV5SyncStateInput {
  /** `undefined`/`null` while the connections request is unavailable. */
  connections: readonly HomeV5SyncConnection[] | undefined;
  connectionsLoading?: boolean;
  connectionsError?: boolean;
  /** Source of the focused game's hours (primary playtime row). */
  playtimeSource?: UserPlaytime.source;
  /** Status of the focused game in the library, when it is there. */
  libraryStatus?:
    | "playing"
    | "finished"
    | "planned"
    | "dropped"
    | "ongoing"
    | null;
  lastPlayedDate?: string | null;
  /** Whole hours shown by the suggestion copy. */
  hours?: number | null;
  /** "Agora não" already chosen on this device for this user+game. */
  suggestionDismissed?: boolean;
  now?: Date;
}

/**
 * `lastPlayedDate` was 7 days ago or less. Future dates (clock skew) count as
 * inside the window.
 */
export function isHomeV5SuggestionWindow(
  lastPlayedDate: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!lastPlayedDate) return false;
  const playedAt = new Date(lastPlayedDate).getTime();
  if (!Number.isFinite(playedAt)) return false;
  const windowMs = HOME_V5_STATUS_SUGGESTION_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return now.getTime() - playedAt <= windowMs;
}

function asConnection(connection: HomeV5SyncConnection): OwnUserConnectionDto {
  return connection as unknown as OwnUserConnectionDto;
}

/**
 * Resolves the sync state of the focused game. Pure so the priority can be
 * tested; the component only wires the data sources and actions.
 */
export function resolveHomeV5SyncState({
  connections,
  connectionsLoading = false,
  connectionsError = false,
  playtimeSource,
  libraryStatus,
  lastPlayedDate,
  hours,
  suggestionDismissed = false,
  now = new Date(),
}: ResolveHomeV5SyncStateInput): HomeV5SyncState {
  // Loading or error on the connections read: show nothing.
  if (connectionsLoading || connectionsError || connections == null) {
    return { kind: "none" };
  }

  // 1) No viable store connected at all.
  if (!connections.some((connection) => connection.isPlaytimeImportViable)) {
    return { kind: "noStore" };
  }

  // The state describes the store the focused game's hours come from.
  if (!playtimeSource) return { kind: "none" };
  const store = HOME_V5_SOURCE_CONNECTION[playtimeSource];

  // Source without a syncable store (emulator, old Nintendo, ...).
  if (!store) return { kind: "manual" };

  const connection = connections.find((current) => current.type === store);

  // The source's store is not among the viewer's connections, while another
  // store is: those hours can only have been informed by hand.
  if (!connection) return { kind: "manual" };

  // 2) Needs a new login.
  if (isConnectionReauthRequired(asConnection(connection))) {
    return {
      kind: "reauth",
      store,
      lastSyncedAt: connection.lastSyncedAt ?? null,
    };
  }

  // 3) Last sync failed in a way a retry can fix.
  if (isConnectionSyncFailed(asConnection(connection))) {
    return { kind: "failed", store, outcome: connection.lastSyncOutcome };
  }

  // 4) Imported hours with a status nobody updates.
  if (
    !suggestionDismissed &&
    (libraryStatus === "planned" || libraryStatus === "dropped") &&
    isHomeV5SuggestionWindow(lastPlayedDate, now)
  ) {
    return {
      kind: "suggestion",
      store,
      status: libraryStatus,
      hours: Math.max(1, Math.round(hours ?? 1)),
    };
  }

  // 5) Connected, no completed sync yet (or right after "Tentar de novo").
  if (!connection.lastSyncedAt) {
    return { kind: "syncing", store };
  }

  // 6) Up to date.
  return { kind: "upToDate", store, lastSyncedAt: connection.lastSyncedAt };
}

/** States drawn as a single line under the hours. */
export function isHomeV5SyncLineState(state: HomeV5SyncState): boolean {
  return (
    state.kind === "upToDate" ||
    state.kind === "syncing" ||
    state.kind === "manual"
  );
}

/** States drawn as a card between the action buttons and the covers. */
export function isHomeV5SyncCardState(state: HomeV5SyncState): boolean {
  return !isHomeV5SyncLineState(state) && state.kind !== "none";
}
