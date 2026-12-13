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
import { getConnectionName } from "#@/components/connections/util/getConnectionName";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { createErrorNotification } from "#@/util";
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

/** State of one store row, derived only from real connection data. */
export function getStoreState(
  connection: OwnUserConnectionDto | undefined,
): OnboardingStoreState {
  if (!connection) return "available";

  if (
    connection.authStatus === OwnUserConnectionDto.authStatus.REAUTH_REQUIRED
  ) {
    return "error";
  }

  // Connected, but the first discovery never completed. A store that cannot
  // import has no sync to wait for.
  if (!connection.lastSyncedAt && connection.isImporterViable) {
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
      store.connection.authStatus === OwnUserConnectionDto.authStatus.CONNECTED,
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
}

/**
 * Store connections of the stores step. It reads the offered stores and the
 * viewer's own connections (the same cache the preferences pages use) and polls
 * only while a first sync is running, for a bounded time.
 */
export function useOnboardingStores(): UseOnboardingStoresResult {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [pollCount, setPollCount] = useState(0);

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
        state: getStoreState(connection),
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
        state: getStoreState(connection),
      });
    }

    return result;
  }, [availableQuery.data, connectionsQuery.data]);

  const isSyncing = rows.some((row) => row.state === "syncing");
  const shouldPoll = isSyncing && pollCount < STORES_MAX_POLLS;
  const { refetch: refetchConnections } = connectionsQuery;

  useEffect(() => {
    if (!shouldPoll) return;

    const timer = setInterval(() => {
      setPollCount((count) => count + 1);
      void refetchConnections();
    }, STORES_POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [shouldPoll, refetchConnections]);

  // A sync that finishes (or a store just connected) starts a fresh budget.
  // (The timer effect above stops on its own when `shouldPoll` turns false.)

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
          await ImporterService.importerControllerImportBatchV1(type, {
            importAll: true,
          });
        } catch (error) {
          // The flow never waits for the import: the user can keep going and
          // import again from the importer screens.
          createErrorNotification(error as Error);
        }
      }),
    );

    void queryClient.invalidateQueries({ queryKey: ["connections"] });
    void invalidateLibraryContentQueries(queryClient);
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
    isPollingSuspended: isSyncing && pollCount >= STORES_MAX_POLLS,
    hasImportSource: importableTypes.length > 0,
    importableTypes,
    startImports,
  };
}
