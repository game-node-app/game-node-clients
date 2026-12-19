import { useDebouncedValue } from "@mantine/hooks";
import {
  ImporterBatchImportRequestDto,
  ImporterBatchStatusRequestDto,
  ImporterService,
} from "@repo/wrapper/server";
import type {
  ConnectionCreateDto,
  Game,
  UserConnectionDto,
} from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnUserConnectionByType } from "#@/components/connections/hooks/useOwnUserConnectionByType";
import { useRetryConnectionSync } from "#@/components/connections/hooks/useRetryConnectionSync";
import { getConnectionName } from "#@/components/connections/util/getConnectionName";
import { isConnectionSyncFailed } from "#@/components/connections/util/connectionSyncState";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { useInfiniteImporterEntries } from "#@/components/importer/hooks/useImporterEntries";
import {
  getImporterQueueErrorKind,
  getProviderPrivacyUrl,
  IMPORTER_VALID_SOURCES,
  isPrivateLibraryError,
  type ImporterOrderBy,
  type ImporterRowStatus,
  type ImporterSource,
} from "#@/components/importer/util/importerFormat";
import { createErrorNotification, trackEvent } from "#@/util";

export interface ImporterItem {
  gameId: number;
  externalGameIds: number[];
  primaryExternalGameId: number;
  name: string;
  game: Game;
  isInLibrary: boolean;
  playtimeMinutes: number | null;
  lastPlayedAt: string | null;
}

export type ImporterPhase = "browsing" | "importing" | "result";

export type ImporterScreenState =
  | "invalid"
  | "loading"
  | "private"
  | "error"
  | "allImported"
  | "ready";

export interface ImporterProgressState {
  total: number;
  completed: number;
  imported: number;
  failedGameIds: number[];
  failedGameNames: string[];
  stopped: boolean;
  stopping: boolean;
  statusUsed: ImporterBatchImportRequestDto.status;
}

export type ImporterSelectAllState = "unchecked" | "indeterminate" | "checked";

export type ImporterStartMode = "selected" | "all" | "retryFailed";

export interface StartImportOptions {
  mode: ImporterStartMode;
  statusOverride?: ImporterBatchImportRequestDto.status;
  collectionIdsOverride?: string[];
}

export interface UseImporterControllerProps {
  source: string;
  onHapticLight?: () => void;
  onHapticSuccess?: () => void;
}

export const IMPORTER_BATCH_SIZE = 10;

const DEFAULT_STATUS = ImporterBatchImportRequestDto.status.PLANNED;

/**
 * Shared importer state machine used by both the Web and Mobile screens.
 *
 * It owns the queue query, selection model and the batched import/ignore
 * actions. Views only render its state, which keeps behavior identical on
 * both platforms and avoids an extra round-trip per game.
 */
export function useImporterController({
  source,
  onHapticLight,
  onHapticSuccess,
}: UseImporterControllerProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const queryClient = useQueryClient();

  const isValidSource = (IMPORTER_VALID_SOURCES as readonly string[]).includes(
    source,
  );
  const normalizedSource = source as ImporterSource;

  const connectionQuery = useOwnUserConnectionByType(
    normalizedSource as ConnectionCreateDto.type,
  );
  const connection = connectionQuery.data;
  const retrySync = useRetryConnectionSync();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearchInput] = useDebouncedValue(searchInput, 250);
  const debouncedSearch = debouncedSearchInput.trim() || undefined;

  const [orderBy, setOrderBy] = useState<ImporterOrderBy | undefined>(
    undefined,
  );
  const [phase, setPhase] = useState<ImporterPhase>("browsing");
  const [initialStatus, setInitialStatus] =
    useState<ImporterBatchImportRequestDto.status>(DEFAULT_STATUS);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>(
    [],
  );
  const [rowStates, setRowStates] = useState<Record<number, ImporterRowStatus>>(
    {},
  );
  const [ignoredGameIds, setIgnoredGameIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [selectAllMode, setSelectAllMode] = useState(false);
  const [selectedGameIds, setSelectedGameIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [excludedGameIds, setExcludedGameIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [progress, setProgress] = useState<ImporterProgressState | null>(null);
  const [isIgnoring, setIsIgnoring] = useState(false);
  const [isRetryingQueue, setIsRetryingQueue] = useState(false);
  const retryQueueRef = useRef(false);
  const stopRequestedRef = useRef(false);

  const entriesQuery = useInfiniteImporterEntries({
    source,
    search: debouncedSearch,
    orderBy,
    excludeInLibrary: false,
    enabled: isValidSource,
  });

  // A source switch starts a brand-new flow: searching the previous platform
  // after the switch could otherwise send external ids to the wrong source.
  useEffect(() => {
    stopRequestedRef.current = false;
    // oxlint-disable-next-line react/set-state-in-effect -- reset the flow for the new source
    setSearchInput("");
    setOrderBy(undefined);
    setSelectAllMode(false);
    setSelectedGameIds(new Set());
    setExcludedGameIds(new Set());
    setRowStates({});
    setIgnoredGameIds(new Set());
    setPhase("browsing");
    setInitialStatus(DEFAULT_STATUS);
    setSelectedCollectionIds([]);
    setProgress(null);
  }, [source]);

  const { items, rawGameIds } = useMemo(() => {
    const pages = entriesQuery.data?.pages;
    if (!pages) {
      return { items: [] as ImporterItem[], rawGameIds: new Set<number>() };
    }

    const byGameId = new Map<number, ImporterItem>();
    const allGameIds = new Set<number>();

    for (const page of pages) {
      for (const entry of page.data) {
        const gameId = entry.gameId ?? entry.game?.id;
        if (gameId == null) continue;
        allGameIds.add(gameId);
        if (ignoredGameIds.has(gameId)) continue;

        const existing = byGameId.get(gameId);
        if (existing) {
          existing.externalGameIds.push(entry.id);
          existing.isInLibrary = existing.isInLibrary || entry.isInLibrary;
          if (
            existing.playtimeMinutes == null &&
            entry.playtimeMinutes != null
          ) {
            existing.playtimeMinutes = entry.playtimeMinutes;
          }
          if (existing.lastPlayedAt == null && entry.lastPlayedAt != null) {
            existing.lastPlayedAt = entry.lastPlayedAt;
          }
          continue;
        }

        byGameId.set(gameId, {
          gameId,
          externalGameIds: [entry.id],
          primaryExternalGameId: entry.id,
          name: entry.game?.name ?? entry.name ?? String(gameId),
          game: entry.game,
          isInLibrary: entry.isInLibrary,
          playtimeMinutes: entry.playtimeMinutes ?? null,
          lastPlayedAt: entry.lastPlayedAt ?? null,
        });
      }
    }

    return { items: Array.from(byGameId.values()), rawGameIds: allGameIds };
  }, [entriesQuery.data?.pages, ignoredGameIds]);

  const itemsByGameId = useMemo(() => {
    const map = new Map<number, ImporterItem>();
    for (const item of items) map.set(item.gameId, item);
    return map;
  }, [items]);

  const firstPage = entriesQuery.data?.pages[0];
  const serverSummary = firstPage?.summary;

  const summary = useMemo(() => {
    const baseTotalFound =
      serverSummary?.totalFound ??
      firstPage?.pagination?.totalItems ??
      items.length;
    const baseInLibraryCount =
      serverSummary?.inLibraryCount ??
      items.filter((item) => item.isInLibrary).length;
    const baseAvailableCount =
      serverSummary?.availableCount ??
      Math.max(0, baseTotalFound - baseInLibraryCount);

    const importedNowCount = items.filter(
      (item) => !item.isInLibrary && rowStates[item.gameId] === "imported",
    ).length;

    // Only subtract ignored games that are still present in the current server
    // payload; once the refetch completes, serverSummary already excludes them.
    let pendingIgnoredCount = 0;
    for (const gameId of ignoredGameIds) {
      if (rawGameIds.has(gameId)) pendingIgnoredCount += 1;
    }

    return {
      totalFound: Math.max(0, baseTotalFound - pendingIgnoredCount),
      inLibraryCount: baseInLibraryCount + importedNowCount,
      availableCount: Math.max(
        0,
        baseAvailableCount - importedNowCount - pendingIgnoredCount,
      ),
      hasPlaytime:
        serverSummary?.hasPlaytime ??
        items.some((item) => item.playtimeMinutes != null),
      hasLastPlayed: items.some((item) => item.lastPlayedAt != null),
    };
  }, [
    serverSummary,
    firstPage?.pagination?.totalItems,
    items,
    rawGameIds,
    rowStates,
    ignoredGameIds,
  ]);

  const activeOrderBy: ImporterOrderBy =
    orderBy ?? (summary.hasPlaytime ? "playtime" : "name");

  function getRowState(gameId: number): ImporterRowStatus {
    return rowStates[gameId] ?? "idle";
  }

  function isItemSelectable(item: ImporterItem): boolean {
    if (phase === "importing") return false;
    if (item.isInLibrary) return false;
    const rowState = getRowState(item.gameId);
    return rowState === "idle" || rowState === "failed";
  }

  function isSelected(gameId: number): boolean {
    const item = itemsByGameId.get(gameId);
    if (!item || !isItemSelectable(item)) return false;
    return selectAllMode
      ? !excludedGameIds.has(gameId)
      : selectedGameIds.has(gameId);
  }

  const selectedCount = selectAllMode
    ? Math.max(0, summary.availableCount - excludedGameIds.size)
    : selectedGameIds.size;

  const selectAllState: ImporterSelectAllState =
    selectedCount === 0
      ? "unchecked"
      : summary.availableCount > 0 && selectedCount >= summary.availableCount
        ? "checked"
        : "indeterminate";

  function clearSelection() {
    setSelectAllMode(false);
    setSelectedGameIds(new Set());
    setExcludedGameIds(new Set());
  }

  function toggleGame(gameId: number) {
    if (phase === "importing") return;

    const item = itemsByGameId.get(gameId);
    if (!item || !isItemSelectable(item)) return;

    if (phase === "result") {
      // Leave the result summary without discarding the badges of games that
      // were already imported; the clicked row can join a new selection.
      setPhase("browsing");
    }

    if (selectAllMode) {
      setExcludedGameIds((previous) => {
        const next = new Set(previous);
        if (next.has(gameId)) {
          next.delete(gameId);
        } else {
          next.add(gameId);
        }
        return next;
      });
    } else {
      setSelectedGameIds((previous) => {
        const next = new Set(previous);
        if (next.has(gameId)) {
          next.delete(gameId);
        } else {
          next.add(gameId);
        }
        return next;
      });
    }

    onHapticLight?.();
  }

  function toggleSelectAll() {
    if (phase === "importing") return;

    if (selectAllState === "checked") {
      clearSelection();
    } else {
      setSelectAllMode(true);
      setSelectedGameIds(new Set());
      setExcludedGameIds(new Set());
    }

    onHapticLight?.();
  }

  function getExternalIdsForGames(gameIds: Set<number>): number[] {
    const externalGameIds: number[] = [];
    for (const item of items) {
      if (gameIds.has(item.gameId)) {
        externalGameIds.push(...item.externalGameIds);
      }
    }
    return externalGameIds;
  }

  async function runBatchedImport(
    targets: ImporterItem[],
    status: ImporterBatchImportRequestDto.status,
    collectionIds: string[],
  ) {
    if (targets.length === 0) return;

    const targetGameIds = targets.map((item) => item.gameId);

    setPhase("importing");
    setRowStates((previous) => {
      const next = { ...previous };
      for (const gameId of targetGameIds) next[gameId] = "queued";
      return next;
    });
    setProgress({
      total: targets.length,
      completed: 0,
      imported: 0,
      failedGameIds: [],
      failedGameNames: [],
      stopped: false,
      stopping: false,
      statusUsed: status,
    });

    let completed = 0;
    let imported = 0;
    const failedGameIds: number[] = [];
    const failedGameNames: string[] = [];
    let stopped = false;
    let attemptedBatches = 0;
    let failedBatches = 0;

    for (let index = 0; index < targets.length; index += IMPORTER_BATCH_SIZE) {
      const chunk = targets.slice(index, index + IMPORTER_BATCH_SIZE);
      const chunkGameIds = chunk.map((item) => item.gameId);

      if (stopRequestedRef.current) {
        const remainingGameIds = targets
          .slice(index)
          .map((item) => item.gameId);
        setRowStates((previous) => {
          const next = { ...previous };
          for (const gameId of remainingGameIds) {
            if (next[gameId] === "queued") next[gameId] = "idle";
          }
          return next;
        });
        stopped = true;
        setProgress((previous) =>
          previous ? { ...previous, stopped: true, stopping: false } : previous,
        );
        break;
      }

      setRowStates((previous) => {
        const next = { ...previous };
        for (const gameId of chunkGameIds) next[gameId] = "importing";
        return next;
      });

      attemptedBatches += 1;

      try {
        const result = await ImporterService.importerControllerImportBatchV1(
          normalizedSource,
          {
            externalGameIds: chunk.flatMap((item) => item.externalGameIds),
            status,
            collectionIds,
          },
        );

        completed += chunk.length;
        imported += result.importedCount;
        setRowStates((previous) => {
          const next = { ...previous };
          for (const gameId of chunkGameIds) next[gameId] = "imported";
          return next;
        });
      } catch {
        completed += chunk.length;
        failedBatches += 1;
        failedGameIds.push(...chunkGameIds);
        failedGameNames.push(...chunk.map((item) => item.name));
        setRowStates((previous) => {
          const next = { ...previous };
          for (const gameId of chunkGameIds) next[gameId] = "failed";
          return next;
        });
      }

      setProgress((previous) =>
        previous
          ? {
              ...previous,
              completed,
              imported,
              failedGameIds: [...failedGameIds],
              failedGameNames: [...failedGameNames],
            }
          : previous,
      );
    }

    setProgress((previous) =>
      previous ? { ...previous, stopped, stopping: false } : previous,
    );
    setPhase("result");
    clearSelection();
    queryClient.invalidateQueries({ queryKey: ["connections", "own"] });
    void invalidateLibraryContentQueries(queryClient);
    onHapticSuccess?.();

    trackEvent("import_finished", {
      source: normalizedSource,
      surface: "importer",
      outcome: stopped
        ? "stopped"
        : failedBatches === 0
          ? "success"
          : failedBatches === attemptedBatches
            ? "failed"
            : "partial",
      requested_count: targets.length,
      imported_count: imported,
    });
  }

  async function runImportAll(
    targets: ImporterItem[],
    status: ImporterBatchImportRequestDto.status,
    collectionIds: string[],
    excludeExternalGameIds?: number[],
  ) {
    const targetGameIds = targets.map((item) => item.gameId);
    const total =
      summary.availableCount > 0
        ? Math.max(summary.availableCount, targets.length)
        : targets.length;

    setPhase("importing");
    setRowStates((previous) => {
      const next = { ...previous };
      for (const gameId of targetGameIds) next[gameId] = "queued";
      return next;
    });
    setProgress({
      total,
      completed: 0,
      imported: 0,
      failedGameIds: [],
      failedGameNames: [],
      stopped: false,
      stopping: false,
      statusUsed: status,
    });
    setRowStates((previous) => {
      const next = { ...previous };
      for (const gameId of targetGameIds) next[gameId] = "importing";
      return next;
    });

    let importedCount = 0;
    let failed = false;

    try {
      const result = await ImporterService.importerControllerImportBatchV1(
        normalizedSource,
        {
          importAll: true,
          excludeExternalGameIds,
          status,
          collectionIds,
        },
      );

      importedCount = result.importedCount;
      setRowStates((previous) => {
        const next = { ...previous };
        for (const gameId of targetGameIds) next[gameId] = "imported";
        return next;
      });
      setProgress((previous) =>
        previous
          ? {
              ...previous,
              completed: previous.total,
              imported: result.importedCount,
              stopping: false,
            }
          : previous,
      );
    } catch {
      failed = true;
      setRowStates((previous) => {
        const next = { ...previous };
        for (const gameId of targetGameIds) next[gameId] = "failed";
        return next;
      });
      setProgress((previous) =>
        previous
          ? {
              ...previous,
              completed: previous.total,
              failedGameIds: targetGameIds,
              failedGameNames: targets.map((item) => item.name),
              stopping: false,
            }
          : previous,
      );
    }

    setPhase("result");
    clearSelection();
    queryClient.invalidateQueries({ queryKey: ["connections", "own"] });
    void invalidateLibraryContentQueries(queryClient);
    onHapticSuccess?.();

    trackEvent("import_finished", {
      source: normalizedSource,
      surface: "importer",
      outcome: failed ? "failed" : "success",
      requested_count: total,
      imported_count: importedCount,
    });
  }

  async function startImport({
    mode,
    statusOverride,
    collectionIdsOverride,
  }: StartImportOptions) {
    if (phase === "importing" || isIgnoring) return;

    const status = statusOverride ?? initialStatus;
    const collectionIds = collectionIdsOverride ?? selectedCollectionIds;
    stopRequestedRef.current = false;

    if (mode === "retryFailed") {
      const failedGameIds = new Set(progress?.failedGameIds ?? []);
      const targets = items.filter((item) => failedGameIds.has(item.gameId));
      await runBatchedImport(targets, status, collectionIds);
      return;
    }

    if (mode === "selected") {
      if (selectAllMode && entriesQuery.hasNextPage) {
        const targets = items.filter((item) => isSelected(item.gameId));
        await runImportAll(
          targets,
          status,
          collectionIds,
          getExternalIdsForGames(excludedGameIds),
        );
        return;
      }

      const targets = items.filter((item) => isSelected(item.gameId));
      await runBatchedImport(targets, status, collectionIds);
      return;
    }

    const loadedSelectableItems = items.filter((item) =>
      isItemSelectable(item),
    );
    const allAvailableLoaded =
      !entriesQuery.hasNextPage &&
      !debouncedSearch &&
      loadedSelectableItems.length >= summary.availableCount;

    if (allAvailableLoaded) {
      await runBatchedImport(loadedSelectableItems, status, collectionIds);
    } else {
      await runImportAll(loadedSelectableItems, status, collectionIds);
    }
  }

  function requestStopImport() {
    if (phase !== "importing") return;
    stopRequestedRef.current = true;
    setProgress((previous) =>
      previous ? { ...previous, stopping: true } : previous,
    );
  }

  function continueImporting() {
    stopRequestedRef.current = false;
    setPhase("browsing");
    setRowStates({});
    setIgnoredGameIds(new Set());
    setProgress(null);
    clearSelection();
    void entriesQuery.refetch();
  }

  async function ignoreSelected() {
    if (isIgnoring || phase === "importing") return;

    const selectedItems = items.filter((item) => isSelected(item.gameId));
    if (selectedItems.length === 0) return;

    const selectedGameIds = selectedItems.map((item) => item.gameId);
    const externalGameIds = selectedItems.flatMap(
      (item) => item.externalGameIds,
    );

    setIsIgnoring(true);

    try {
      if (selectAllMode && entriesQuery.hasNextPage) {
        await ImporterService.importerControllerChangeStatusBatchV1({
          source: normalizedSource as ImporterBatchStatusRequestDto.source,
          applyToAll: true,
          excludeExternalGameIds: getExternalIdsForGames(excludedGameIds),
          status: ImporterBatchStatusRequestDto.status.IGNORED,
        });
      } else {
        await ImporterService.importerControllerChangeStatusBatchV1({
          source: normalizedSource as ImporterBatchStatusRequestDto.source,
          externalGameIds,
          status: ImporterBatchStatusRequestDto.status.IGNORED,
        });
      }

      setIgnoredGameIds((previous) => {
        const next = new Set(previous);
        for (const gameId of selectedGameIds) next.add(gameId);
        return next;
      });
      clearSelection();
      queryClient.invalidateQueries({ queryKey: ["connections", "own"] });
      queryClient.invalidateQueries({ queryKey: ["importer", "entries"] });
    } catch (err) {
      // Keep the selection so the user can retry the exact same batch.
      createErrorNotification(
        err instanceof Error ? err : new Error(String(err)),
      );
    } finally {
      setIsIgnoring(false);
    }
  }

  async function retryQueue() {
    if (retryQueueRef.current) return;
    retryQueueRef.current = true;
    setIsRetryingQueue(true);
    try {
      // Retrying from inside a source also clears a failed sync on the server,
      // so the connection stops reporting a failure once the entries read succeeds.
      if (isConnectionSyncFailed(connection)) {
        await retrySync.mutateAsync(connection!.type).catch(() => {});
      }
      if (entriesQuery.isFetchNextPageError) {
        await entriesQuery.fetchNextPage();
      } else {
        await entriesQuery.refetch();
      }
    } finally {
      retryQueueRef.current = false;
      setIsRetryingQueue(false);
    }
  }

  // A failed next page keeps the loaded rows and uses an inline retry banner.
  const isPaginationError =
    entriesQuery.isFetchNextPageError || entriesQuery.isFetchPreviousPageError;
  const isQueueError = entriesQuery.isError && !isPaginationError;
  const isBrowsing = phase === "browsing";

  let screenState: ImporterScreenState;
  if (!isValidSource) {
    screenState = "invalid";
  } else if (entriesQuery.isLoading && items.length === 0) {
    screenState = "loading";
  } else if (
    isBrowsing &&
    isQueueError &&
    isPrivateLibraryError(entriesQuery.error)
  ) {
    screenState = "private";
  } else if (isBrowsing && isQueueError) {
    screenState = "error";
  } else if (
    !debouncedSearch &&
    !entriesQuery.isLoading &&
    !isQueueError &&
    summary.availableCount === 0 &&
    phase === "browsing"
  ) {
    screenState = "allImported";
  } else {
    screenState = "ready";
  }

  const queueErrorKind = getImporterQueueErrorKind(
    entriesQuery.error,
    connection,
  );
  const sourceName = isValidSource
    ? getConnectionName(normalizedSource as UserConnectionDto.type)
    : source.charAt(0).toUpperCase() + source.slice(1);
  const privacyUrl = getProviderPrivacyUrl(source, connection?.sourceUserId);

  return {
    source,
    isValidSource,
    normalizedSource,
    sourceName,
    privacyUrl,
    userId,
    connection,
    connectionError: connectionQuery.error,
    entriesQuery,
    items,
    summary,
    activeOrderBy,
    orderBy,
    setOrderBy,
    searchInput,
    setSearchInput,
    debouncedSearch,
    phase,
    progress,
    screenState,
    queueErrorKind,
    retryQueue,
    isRetryingQueue,
    rowStates,
    getRowState,
    initialStatus,
    setInitialStatus,
    selectedCollectionIds,
    setSelectedCollectionIds,
    selectAllMode,
    selectedGameIds,
    excludedGameIds,
    ignoredGameIds,
    selectedCount,
    selectAllState,
    isSelected,
    toggleGame,
    toggleSelectAll,
    clearSelection,
    startImport,
    requestStopImport,
    continueImporting,
    ignoreSelected,
    isIgnoring,
    t,
  };
}
