import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ConnectionsService,
  ImporterService,
  OwnUserConnectionDto,
  UserConnectionDto,
  type FindAvailableConnectionsResponseDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import {
  isConnectionReauthRequired,
  isConnectionSyncFailureOutcome,
} from "#@/components/connections/util/connectionSyncState";
import { getConnectionName } from "#@/components/connections/util/getConnectionName";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { createErrorNotification, trackEvent } from "#@/util";
import { getProviderPrivacyUrl } from "#@/components/importer/util/importerFormat";
import type { OnboardingStoreState } from "../types";

/** Polling of a first sync: a few seconds apart, for a bounded time. */
export const STORES_POLL_INTERVAL_MS = 4000;
export const STORES_MAX_POLLS = 12;

/** Rows the stores step always shows first, in this order. */
export const ONBOARDING_PRIMARY_STORE_TYPES = [
  UserConnectionDto.type.STEAM,
  UserConnectionDto.type.PSN,
  UserConnectionDto.type.XBOX,
] as const;

/** Outcomes in which the server says the sync failed and nothing was imported. */
export const isSyncFailureOutcome = isConnectionSyncFailureOutcome;

/** Whether the store has to be authenticated again before it can sync. */
export const requiresReauth = isConnectionReauthRequired;

/**
 * Privacy page that can unblock a failed row: the store refused to expose the
 * library, so retrying alone keeps failing until the user makes it public.
 */
export function getStorePrivacyUrl(
  row: Pick<StoreConnectionRow, "type" | "state" | "connection">,
): string | null {
  if (
    row.state !== "error" ||
    requiresReauth(row.connection) ||
    row.connection?.lastSyncOutcome !==
      OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE
  ) {
    return null;
  }

  return getProviderPrivacyUrl(row.type, row.connection.sourceUserId);
}

/**
 * State of one store row, derived only from real connection data. Polling that
 * gave up does not leave a row spinning forever: it becomes connected with the
 * background note, while a failed sync stays an error until it is retried.
 */
export function getStoreState(
  connection: OwnUserConnectionDto | undefined,
  options?: { isPollingSuspended?: boolean },
): OnboardingStoreState {
  if (!connection) return "available";

  if (requiresReauth(connection)) return "error";

  // Connected, but the first discovery never completed. A store that cannot
  // import has no sync to wait for.
  if (!connection.lastSyncedAt && connection.isImporterViable) {
    if (isSyncFailureOutcome(connection.lastSyncOutcome)) return "error";
    if (options?.isPollingSuspended) return "connected";

    return "syncing";
  }

  return "connected";
}

/** Whether the store can be imported from at all. */
export function isStoreImportable(
  store: Pick<StoreConnectionRow, "connection" | "provider">,
): boolean {
  return Boolean(
    store.connection &&
      store.provider?.isImporterViable &&
      store.connection.authStatus ===
        OwnUserConnectionDto.authStatus.CONNECTED &&
      getStoreState(store.connection) !== "error",
  );
}

/**
 * Whether continuing should fire the import for this store: it is importable,
 * this flow has not imported it yet, and there is something to import.
 */
export function shouldStartImport(
  store: Pick<StoreConnectionRow, "connection" | "provider">,
  startedImports: readonly string[],
): boolean {
  if (!isStoreImportable(store)) return false;

  const connection = store.connection!;

  if (startedImports.includes(connection.type)) return false;

  // Already synced with nothing left to import: a second run would be a no-op.
  if (connection.lastSyncedAt && (connection.unprocessedCount ?? 0) === 0) {
    return false;
  }

  return true;
}

export interface StoreConnectionRow {
  type: UserConnectionDto.type;
  name: string;
  provider: FindAvailableConnectionsResponseDto | undefined;
  connection: OwnUserConnectionDto | undefined;
  state: OnboardingStoreState;
}

export interface UseOnboardingStoresResult {
  /** Steam, PlayStation and Xbox, in order; empty while the read runs. */
  primaryStores: StoreConnectionRow[];
  /** Every other offered store, in the order the API lists them. */
  otherStores: StoreConnectionRow[];
  isLoading: boolean;
  /** The available list could not be read; connecting is still offered. */
  availableError: boolean;
  /** The viewer's own connections could not be read. */
  connectionsError: boolean;
  refetch: () => void;
  /** Some store is still on its first sync. */
  isSyncing: boolean;
  /** Polling gave up; the import keeps running on the server. */
  isPollingSuspended: boolean;
  hasImportSource: boolean;
  /** Stores whose import the next continue should fire. */
  importableTypes: UserConnectionDto.type[];
  startImports: (types: UserConnectionDto.type[]) => Promise<void>;
  /** Asks the server to sync the store again after a failure. */
  retrySync: (type: UserConnectionDto.type) => Promise<void>;
}

/**
 * Store connections of the stores step. It reads the offered stores and the
 * viewer's own connections (the same cache the preferences pages use) and polls
 * only while a first sync is running, for a bounded time.
 */
export function useOnboardingStores(): UseOnboardingStoresResult {
  const userId = useUserId();
  const queryClient = useQueryClient();
  // Polling budget of the current run of pending syncs. It is keyed by the set
  // of stores still syncing, so a finished sync (or a store just connected)
  // starts a fresh budget without resetting state from an effect.
  const [pollRun, setPollRun] = useState({ key: "", count: 0 });
  // Retries the server has not answered yet: their rows already read as syncing.
  const [retryingTypes, setRetryingTypes] = useState<UserConnectionDto.type[]>(
    [],
  );

  const availableQuery = useQuery({
    queryKey: ["connections", "available"],
    queryFn: () =>
      ConnectionsService.connectionsControllerFindAvailableConnectionsV1(),
  });

  const connectionsQuery = useQuery({
    queryKey: ["connections", "own"],
    queryFn: () => ConnectionsService.connectionsControllerFindOwnV1(),
    enabled: !!userId,
    retry: 1,
  });

  // A first sync is pending until the server reports an answer for it, either
  // success or a failure outcome.
  const pendingSyncKey = useMemo(
    () =>
      (connectionsQuery.data ?? [])
        .filter((connection) => getStoreState(connection) === "syncing")
        .map((connection) => connection.id)
        .sort((a, b) => a - b)
        .join(","),
    [connectionsQuery.data],
  );
  const hasPendingSync = pendingSyncKey.length > 0;
  const pollCount = pollRun.key === pendingSyncKey ? pollRun.count : 0;

  // Polling stops after a bounded time, but the import keeps running on the
  // server: rows then read as connected with the background note.
  const isPollingSuspended = hasPendingSync && pollCount >= STORES_MAX_POLLS;

  const rows = useMemo<StoreConnectionRow[]>(() => {
    const connections = new Map(
      (connectionsQuery.data ?? []).map((connection) => [
        connection.type,
        connection,
      ]),
    );
    const seen = new Set<UserConnectionDto.type>();
    const result: StoreConnectionRow[] = [];

    // The offered list drives the order; a connection the API no longer offers
    // still gets a row so it can be seen and managed.
    for (const provider of availableQuery.data ?? []) {
      if (seen.has(provider.type)) continue;

      seen.add(provider.type);
      const connection = connections.get(provider.type);

      result.push({
        type: provider.type,
        name: getConnectionName(provider.type),
        provider,
        connection,
        state: retryingTypes.includes(provider.type)
          ? "syncing"
          : getStoreState(connection, { isPollingSuspended }),
      });
    }

    for (const connection of connections.values()) {
      if (seen.has(connection.type)) continue;

      seen.add(connection.type);
      result.push({
        type: connection.type,
        name: getConnectionName(connection.type),
        provider: undefined,
        connection,
        state: retryingTypes.includes(connection.type)
          ? "syncing"
          : getStoreState(connection, { isPollingSuspended }),
      });
    }

    return result;
  }, [
    availableQuery.data,
    connectionsQuery.data,
    isPollingSuspended,
    retryingTypes,
  ]);

  const isSyncing = rows.some((row) => row.state === "syncing");
  const shouldPoll = hasPendingSync && pollCount < STORES_MAX_POLLS;
  const { refetch: refetchConnections } = connectionsQuery;

  useEffect(() => {
    if (!shouldPoll) return;

    const timer = setInterval(() => {
      setPollRun((run) =>
        run.key === pendingSyncKey
          ? { key: run.key, count: run.count + 1 }
          : { key: pendingSyncKey, count: 1 },
      );
      void refetchConnections();
    }, STORES_POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [shouldPoll, pendingSyncKey, refetchConnections]);

  const primaryStores = useMemo(
    () =>
      ONBOARDING_PRIMARY_STORE_TYPES.flatMap((type) => {
        const row = rows.find((candidate) => candidate.type === type);

        return row ? [row] : [];
      }),
    [rows],
  );
  const otherStores = useMemo(
    () =>
      rows.filter(
        (row) =>
          !(ONBOARDING_PRIMARY_STORE_TYPES as readonly string[]).includes(
            row.type,
          ),
      ),
    [rows],
  );

  const importableTypes = useMemo(
    () =>
      rows.filter((row) => shouldStartImport(row, [])).map((row) => row.type),
    [rows],
  );

  const startImports = async (types: UserConnectionDto.type[]) => {
    await Promise.all(
      types.map(async (type) => {
        try {
          const result = await ImporterService.importerControllerImportBatchV1(
            type,
            { importAll: true },
          );
          trackEvent("import_finished", {
            source: type,
            surface: "onboarding",
            outcome: "success",
            requested_count: null,
            imported_count: result.importedCount,
          });
        } catch (error) {
          trackEvent("import_finished", {
            source: type,
            surface: "onboarding",
            outcome: "failed",
            requested_count: null,
            imported_count: 0,
          });
          // The flow never waits for the import: the user can keep going and
          // import again from the importer screens.
          createErrorNotification(error as Error);
        }
      }),
    );

    void queryClient.invalidateQueries({ queryKey: ["connections"] });
    void invalidateLibraryContentQueries(queryClient);
  };

  const retrySync = async (type: UserConnectionDto.type) => {
    setRetryingTypes((types) => [...types, type]);
    try {
      await ConnectionsService.connectionsControllerRetrySyncV1(type);

      // The retry starts a fresh polling budget so the row leaves its error
      // state as soon as the server answers.
      setPollRun({ key: pendingSyncKey, count: 0 });
      await queryClient.invalidateQueries({ queryKey: ["connections", "own"] });
    } catch (error) {
      createErrorNotification(error as Error);
    } finally {
      setRetryingTypes((types) => types.filter((item) => item !== type));
    }
  };

  return {
    primaryStores,
    otherStores,
    isLoading: availableQuery.isLoading || connectionsQuery.isLoading,
    availableError: availableQuery.isError,
    connectionsError: connectionsQuery.isError,
    refetch: () => {
      void availableQuery.refetch();
      void connectionsQuery.refetch();
    },
    isSyncing,
    isPollingSuspended,
    hasImportSource: importableTypes.length > 0,
    importableTypes,
    startImports,
    retrySync,
  };
}
