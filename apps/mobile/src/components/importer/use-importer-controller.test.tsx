// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ApiError,
  ConnectionsService,
  ImporterBatchImportResponseDto,
  ImporterBatchStatusRequestDto,
  ImporterPaginatedResponseDto,
  ImporterService,
  OwnUserConnectionDto,
} from "@repo/wrapper/server";
import type {
  Game,
  ImporterResponseItemDto,
  ImporterSummaryDto,
} from "@repo/wrapper/server";
import {
  IMPORTER_INFINITE_PAGE_SIZE,
  useInfiniteImporterEntries,
} from "../../../../../packages/ui/src/components/importer/hooks/useImporterEntries";
import {
  IMPORTER_BATCH_SIZE,
  useImporterController,
} from "../../../../../packages/ui/src/components/importer/hooks/useImporterController";
import {
  formatImporterPlaytime,
  formatRelativeTime,
  getImporterQueueErrorCopyKey,
  getImporterQueueErrorKind,
  isPrivateLibraryError,
} from "../../../../../packages/ui/src/components/importer/util/importerFormat";
import { setAnalyticsSink } from "../../../../../packages/ui/src/util/analytics";
import dayjs from "dayjs";
import type { TFunction } from "i18next";

const mocks = vi.hoisted(() => {
  const defaultConnection = {
    id: 1,
    type: "steam",
    sourceUserId: "76561198000000000",
    sourceUsername: "tester",
    authStatus: "connected",
    lastSyncOutcome: undefined as string | undefined,
  };
  return {
    showNotification: vi.fn(),
    updateNotification: vi.fn(),
    defaultConnection,
    connection: defaultConnection,
  };
});

vi.mock("@mantine/notifications", () => ({
  notifications: {
    show: mocks.showNotification,
    update: mocks.updateNotification,
  },
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "test-user-id" }),
);

vi.mock(
  "../../../../../packages/ui/src/components/connections/hooks/useOwnUserConnectionByType",
  () => ({
    useOwnUserConnectionByType: () => ({
      data: mocks.connection,
      error: null,
      isLoading: false,
      isError: false,
    }),
  }),
);

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (options?.count !== undefined) {
        return `${key}:${String(options.count)}`;
      }
      return key;
    },
    i18n: { language: "en" },
  }),
}));

function makeEntry(
  id: number,
  overrides: Partial<ImporterResponseItemDto> = {},
): ImporterResponseItemDto {
  return {
    id,
    uid: `steam-${id}`,
    gameId: id,
    name: `Game ${id}`,
    game: { id, name: `Game ${id}`, cover: null } as unknown as Game,
    isInLibrary: false,
    preferredPlatformId: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    psnExtraMappings: null,
    origin: {},
    ...overrides,
  };
}

function makePage(
  entries: ImporterResponseItemDto[],
  options: {
    hasNextPage?: boolean;
    totalItems?: number;
    summary?: ImporterSummaryDto;
  } = {},
): ImporterPaginatedResponseDto {
  return {
    data: entries,
    pagination: {
      totalItems: options.totalItems ?? entries.length,
      totalPages: options.hasNextPage ? 2 : 1,
      hasNextPage: options.hasNextPage ?? false,
    },
    ...(options.summary ? { summary: options.summary } : {}),
  };
}

function makeSummary(
  availableCount: number,
  overrides: Partial<ImporterSummaryDto> = {},
): ImporterSummaryDto {
  return {
    totalFound: availableCount,
    inLibraryCount: 0,
    availableCount,
    hasPlaytime: true,
    ...overrides,
  };
}

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

function createRetryWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: 2, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

function createLibraryPrivateError(): ApiError {
  return new ApiError(
    {} as never,
    {
      status: 400,
      statusText: "Bad Request",
      url: "/v1/importer/steam",
      body: { errorCode: "LIBRARY_PRIVATE", message: "Library is private" },
      ok: false,
    },
    "Library is private",
  );
}

function createApiError(status: number, errorCode?: string): ApiError {
  return new ApiError(
    {} as never,
    {
      status,
      statusText: "Error",
      url: "/v1/importer/steam",
      body: errorCode ? { errorCode, message: errorCode } : null,
      ok: false,
    },
    errorCode ?? `HTTP ${status}`,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.connection = mocks.defaultConnection;
  setAnalyticsSink(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setAnalyticsSink(null);
});

describe("useInfiniteImporterEntries", () => {
  it("paginates in pages of 50 with excludeInLibrary=false and orderBy", async () => {
    const findSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockImplementation((async (
        _source: string,
        _excludeInLibrary: boolean,
        _orderBy: string | undefined,
        _limit: number,
        offset?: number,
      ) => {
        if (offset === 0) {
          return makePage([makeEntry(1)], {
            hasNextPage: true,
            totalItems: 2,
          });
        }
        return makePage([makeEntry(2)], {
          hasNextPage: false,
          totalItems: 2,
        });
      }) as unknown as typeof ImporterService.importerControllerFindUnprocessedEntriesV1);

    const { result } = renderHook(
      () =>
        useInfiniteImporterEntries({
          source: "steam",
          orderBy: "playtime",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(IMPORTER_INFINITE_PAGE_SIZE).toBe(50);
    expect(result.current.queryKey).toEqual([
      "importer",
      "entries",
      "infinite",
      "steam",
      false,
      null,
      "playtime",
    ]);
    expect(findSpy).toHaveBeenNthCalledWith(
      1,
      "steam",
      false,
      "playtime",
      50,
      0,
      undefined,
    );

    await act(async () => {
      await result.current.fetchNextPage();
    });

    expect(findSpy).toHaveBeenNthCalledWith(
      2,
      "steam",
      false,
      "playtime",
      50,
      50,
      undefined,
    );
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
  });

  it("propagates LIBRARY_PRIVATE instead of normalizing it to an empty page", async () => {
    const apiError = createLibraryPrivateError();
    const findSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValue(apiError);

    const { result } = renderHook(
      () => useInfiniteImporterEntries({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(apiError);
    expect(findSpy).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["reauth", createApiError(409, "REAUTH_REQUIRED")],
    ["throttled", createApiError(429, "PROVIDER_THROTTLED")],
    ["unavailable", createApiError(503, "PROVIDER_UNAVAILABLE")],
  ])(
    "does not auto-retry a typed %s provider error",
    async (_label, apiError) => {
      const findSpy = vi
        .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
        .mockRejectedValue(apiError);

      const { result } = renderHook(
        () => useInfiniteImporterEntries({ source: "steam" }),
        { wrapper: createRetryWrapper() },
      );

      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toBe(apiError);
      expect(findSpy).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ["sync failed", createApiError(502, "PROVIDER_SYNC_FAILED")],
    ["network", new Error("network down")],
  ])("retries a generic %s error once", async (_label, apiError) => {
    const findSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValue(apiError);

    const { result } = renderHook(
      () => useInfiniteImporterEntries({ source: "steam" }),
      { wrapper: createRetryWrapper() },
    );

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(apiError);
    expect(findSpy).toHaveBeenCalledTimes(2);
  });
});

describe("useImporterController - selection model", () => {
  it("toggles rows, supports select-all mode with exclusions and resets cleanly", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2), makeEntry(3)], {
        summary: makeSummary(3),
      }),
    );

    const onHapticLight = vi.fn();
    const { result } = renderHook(
      () =>
        useImporterController({
          source: "steam",
          onHapticLight,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(3));

    expect(result.current.activeOrderBy).toBe("playtime");
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.selectAllState).toBe("unchecked");
    expect(result.current.isSelected(1)).toBe(false);

    act(() => result.current.toggleGame(1));
    expect(result.current.selectedCount).toBe(1);
    expect(result.current.isSelected(1)).toBe(true);
    expect(result.current.selectAllState).toBe("indeterminate");

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectAllMode).toBe(true);
    expect(result.current.selectedCount).toBe(3);
    expect(result.current.selectedCount).toBe(
      result.current.summary.availableCount,
    );
    expect(result.current.selectAllState).toBe("checked");
    expect(result.current.isSelected(2)).toBe(true);

    act(() => result.current.toggleGame(2));
    expect(result.current.selectedCount).toBe(2);
    expect(result.current.isSelected(2)).toBe(false);
    expect(result.current.excludedGameIds.has(2)).toBe(true);
    expect(result.current.selectAllState).toBe("indeterminate");

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedCount).toBe(3);
    expect(result.current.excludedGameIds.size).toBe(0);
    expect(result.current.selectAllState).toBe("checked");

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectAllMode).toBe(false);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.selectAllState).toBe("unchecked");

    act(() => result.current.toggleGame(3));
    expect(result.current.selectedCount).toBe(1);
    act(() => result.current.clearSelection());
    expect(result.current.selectedCount).toBe(0);

    expect(onHapticLight).toHaveBeenCalled();
  });
});

describe("useImporterController - import execution", () => {
  it("imports 12 games in batches of 10 and 2 with queued/importing/imported rows", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      makeEntry(index + 1),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(makePage(entries, { summary: makeSummary(12) }));

    let resolveFirstBatch!: (value: ImporterBatchImportResponseDto) => void;
    const firstBatch = new Promise<ImporterBatchImportResponseDto>(
      (resolve) => {
        resolveFirstBatch = resolve;
      },
    );
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockImplementationOnce(() => firstBatch as never)
      .mockResolvedValueOnce({ importedCount: 2, skippedCount: 0 });

    const onHapticSuccess = vi.fn();
    const { result } = renderHook(
      () =>
        useImporterController({
          source: "steam",
          onHapticSuccess,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(12));
    expect(IMPORTER_BATCH_SIZE).toBe(10);

    act(() => {
      void result.current.startImport({ mode: "all" });
    });

    await waitFor(() => expect(result.current.phase).toBe("importing"));

    expect(result.current.progress).toMatchObject({
      total: 12,
      completed: 0,
      imported: 0,
      stopped: false,
      stopping: false,
      statusUsed: "planned",
    });
    expect(result.current.getRowState(1)).toBe("importing");
    expect(result.current.getRowState(10)).toBe("importing");
    expect(result.current.getRowState(11)).toBe("queued");
    expect(importSpy).toHaveBeenCalledTimes(1);
    expect(importSpy).toHaveBeenNthCalledWith(1, "steam", {
      externalGameIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      status: "planned",
      collectionIds: [],
    });

    await act(async () => {
      resolveFirstBatch({ importedCount: 10, skippedCount: 0 });
      await Promise.resolve();
    });

    await waitFor(() => expect(importSpy).toHaveBeenCalledTimes(2));

    expect(importSpy).toHaveBeenNthCalledWith(2, "steam", {
      externalGameIds: [11, 12],
      status: "planned",
      collectionIds: [],
    });

    await waitFor(() => expect(result.current.phase).toBe("result"));

    expect(result.current.getRowState(1)).toBe("imported");
    expect(result.current.getRowState(11)).toBe("imported");
    expect(result.current.progress).toMatchObject({
      total: 12,
      completed: 12,
      imported: 12,
      failedGameIds: [],
    });
    expect(result.current.selectedCount).toBe(0);
    expect(onHapticSuccess).toHaveBeenCalledTimes(1);
  });

  it("stops after the current batch and puts remaining rows back to idle", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      makeEntry(index + 1),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(makePage(entries, { summary: makeSummary(12) }));

    let resolveFirstBatch!: (value: ImporterBatchImportResponseDto) => void;
    const firstBatch = new Promise<ImporterBatchImportResponseDto>(
      (resolve) => {
        resolveFirstBatch = resolve;
      },
    );
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockImplementationOnce(() => firstBatch as never)
      .mockResolvedValue({ importedCount: 2, skippedCount: 0 });

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(12));

    act(() => {
      void result.current.startImport({ mode: "all" });
    });
    await waitFor(() => expect(result.current.phase).toBe("importing"));

    act(() => result.current.requestStopImport());
    expect(result.current.progress?.stopping).toBe(true);

    await act(async () => {
      resolveFirstBatch({ importedCount: 10, skippedCount: 0 });
      await Promise.resolve();
    });

    await waitFor(() => expect(result.current.phase).toBe("result"));

    expect(importSpy).toHaveBeenCalledTimes(1);
    expect(result.current.progress).toMatchObject({
      completed: 10,
      imported: 10,
      stopped: true,
      stopping: false,
    });
    expect(result.current.getRowState(1)).toBe("imported");
    expect(result.current.getRowState(11)).toBe("idle");
    expect(result.current.getRowState(12)).toBe("idle");
  });

  it("marks failed rows selectable again and retries only the failed games", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2)], {
        summary: makeSummary(2),
      }),
    );

    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ importedCount: 2, skippedCount: 0 });

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(2));

    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });

    expect(result.current.phase).toBe("result");
    expect(result.current.getRowState(1)).toBe("failed");
    expect(result.current.getRowState(2)).toBe("failed");
    expect(result.current.progress?.failedGameIds).toEqual([1, 2]);
    expect(result.current.progress?.failedGameNames).toEqual([
      "Game 1",
      "Game 2",
    ]);

    act(() => result.current.toggleGame(1));
    expect(result.current.phase).toBe("browsing");
    expect(result.current.isSelected(1)).toBe(true);

    await act(async () => {
      await result.current.startImport({ mode: "retryFailed" });
    });

    expect(importSpy).toHaveBeenCalledTimes(2);
    expect(importSpy).toHaveBeenNthCalledWith(2, "steam", {
      externalGameIds: [1, 2],
      status: "planned",
      collectionIds: [],
    });
    expect(result.current.phase).toBe("result");
    expect(result.current.getRowState(1)).toBe("imported");
    expect(result.current.getRowState(2)).toBe("imported");
  });
});

describe("useImporterController - analytics", () => {
  it("emits one success event for a batched import run", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      makeEntry(index + 1),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(makePage(entries, { summary: makeSummary(12) }));
    vi.spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockResolvedValueOnce({ importedCount: 10, skippedCount: 0 })
      .mockResolvedValueOnce({ importedCount: 2, skippedCount: 0 });

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(12));

    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });

    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "success",
        requested_count: 12,
        imported_count: 12,
      },
      expect.any(Date),
    );
  });

  it("emits a partial event when some batches fail", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      makeEntry(index + 1),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(makePage(entries, { summary: makeSummary(12) }));
    vi.spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockResolvedValueOnce({ importedCount: 3, skippedCount: 0 })
      .mockRejectedValueOnce(new Error("boom"));

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(12));

    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });

    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "partial",
        requested_count: 12,
        imported_count: 3,
      },
      expect.any(Date),
    );
  });

  it("emits a failed event when every batch fails", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2)], { summary: makeSummary(2) }),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerImportBatchV1",
    ).mockRejectedValue(new Error("boom"));

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(2));

    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });

    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "failed",
        requested_count: 2,
        imported_count: 0,
      },
      expect.any(Date),
    );
  });

  it("emits a stopped event when the user stops the run", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      makeEntry(index + 1),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(makePage(entries, { summary: makeSummary(12) }));

    let resolveFirstBatch!: (value: ImporterBatchImportResponseDto) => void;
    const firstBatch = new Promise<ImporterBatchImportResponseDto>(
      (resolve) => {
        resolveFirstBatch = resolve;
      },
    );
    vi.spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockImplementationOnce(() => firstBatch as never)
      .mockResolvedValue({ importedCount: 2, skippedCount: 0 });

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(12));

    act(() => {
      void result.current.startImport({ mode: "all" });
    });
    await waitFor(() => expect(result.current.phase).toBe("importing"));

    act(() => result.current.requestStopImport());

    await act(async () => {
      resolveFirstBatch({ importedCount: 10, skippedCount: 0 });
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.phase).toBe("result"));

    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "stopped",
        requested_count: 12,
        imported_count: 10,
      },
      expect.any(Date),
    );
  });

  it("emits an import-all success event with the progress total", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2)], {
        hasNextPage: true,
        summary: makeSummary(30),
      }),
    );
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockResolvedValue({ importedCount: 25, skippedCount: 0 });

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(2));

    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });

    expect(importSpy).toHaveBeenCalledWith("steam", {
      importAll: true,
      excludeExternalGameIds: undefined,
      status: "planned",
      collectionIds: [],
    });
    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "success",
        requested_count: 30,
        imported_count: 25,
      },
      expect.any(Date),
    );
  });

  it("emits an import-all failure event", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2)], {
        hasNextPage: true,
        summary: makeSummary(30),
      }),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerImportBatchV1",
    ).mockRejectedValue(new Error("boom"));

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(2));

    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });

    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "failed",
        requested_count: 30,
        imported_count: 0,
      },
      expect.any(Date),
    );
  });

  it("emits a new event for a retry run", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2)], { summary: makeSummary(2) }),
    );
    vi.spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ importedCount: 2, skippedCount: 0 });

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(2));

    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });
    await act(async () => {
      await result.current.startImport({ mode: "retryFailed" });
    });

    expect(sink).toHaveBeenCalledTimes(2);
    expect(sink).toHaveBeenNthCalledWith(
      1,
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "failed",
        requested_count: 2,
        imported_count: 0,
      },
      expect.any(Date),
    );
    expect(sink).toHaveBeenNthCalledWith(
      2,
      "import_finished",
      {
        source: "steam",
        surface: "importer",
        outcome: "success",
        requested_count: 2,
        imported_count: 2,
      },
      expect.any(Date),
    );
  });

  it("emits nothing for a run with no targets", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(makePage([makeEntry(1)], { summary: makeSummary(1) }));

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(1));

    await act(async () => {
      await result.current.startImport({ mode: "retryFailed" });
    });

    expect(sink).not.toHaveBeenCalled();
  });
});

describe("useImporterController - ignore", () => {
  it("optimistically drops ignored games and updates the counters", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2), makeEntry(3)], {
        summary: makeSummary(3),
      }),
    );

    const changeStatusSpy = vi
      .spyOn(ImporterService, "importerControllerChangeStatusBatchV1")
      .mockResolvedValue(undefined);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(3));

    act(() => result.current.toggleGame(1));
    act(() => result.current.toggleGame(3));

    await act(async () => {
      await result.current.ignoreSelected();
    });

    expect(changeStatusSpy).toHaveBeenCalledWith({
      source: "steam",
      externalGameIds: [1, 3],
      status: ImporterBatchStatusRequestDto.status.IGNORED,
    });
    expect(result.current.items.map((item) => item.gameId)).toEqual([2]);
    expect(result.current.ignoredGameIds.has(1)).toBe(true);
    expect(result.current.ignoredGameIds.has(3)).toBe(true);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.summary.totalFound).toBe(1);
    expect(result.current.summary.availableCount).toBe(1);
    expect(result.current.isIgnoring).toBe(false);
  });

  it("keeps the selection and shows an error notification when ignoring fails", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([makeEntry(1), makeEntry(2)], {
        summary: makeSummary(2),
      }),
    );

    const changeStatusSpy = vi
      .spyOn(ImporterService, "importerControllerChangeStatusBatchV1")
      .mockRejectedValue(new Error("Database error"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.items).toHaveLength(2));

    act(() => result.current.toggleGame(1));

    await act(async () => {
      await result.current.ignoreSelected();
    });

    expect(changeStatusSpy).toHaveBeenCalledTimes(1);
    expect(result.current.selectedCount).toBe(1);
    expect(result.current.isSelected(1)).toBe(true);
    expect(result.current.ignoredGameIds.size).toBe(0);
    expect(mocks.showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ color: "red" }),
    );
  });
});

describe("useImporterController - screenState", () => {
  it("is loading while the first page is pending", () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockImplementation(
      (() =>
        new Promise<ImporterPaginatedResponseDto>(
          () => {},
        )) as unknown as typeof ImporterService.importerControllerFindUnprocessedEntriesV1,
    );

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    expect(result.current.screenState).toBe("loading");
  });

  it("is private for a LIBRARY_PRIVATE error", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockRejectedValue(createLibraryPrivateError());

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("private"));
  });

  it("is allImported when nothing is available and no search is active", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([], {
        summary: makeSummary(0, {
          totalFound: 3,
          inLibraryCount: 3,
        }),
      }),
    );

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("allImported"));
  });

  it("is ready when there are available games", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(makePage([makeEntry(1)], { summary: makeSummary(1) }));

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("ready"));
  });

  it("is invalid for an unknown source", () => {
    const findSpy = vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    );

    const { result } = renderHook(
      () => useImporterController({ source: "not-a-source" }),
      { wrapper: createWrapper() },
    );

    expect(result.current.screenState).toBe("invalid");
    expect(findSpy).not.toHaveBeenCalled();
  });

  it.each([
    ["reauth_required", createApiError(409, "REAUTH_REQUIRED")],
    ["throttled", createApiError(429, "PROVIDER_THROTTLED")],
    ["unavailable", createApiError(503, "PROVIDER_UNAVAILABLE")],
    ["generic", createApiError(502, "PROVIDER_SYNC_FAILED")],
  ] as const)("classifies an error state as %s", async (kind, apiError) => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockRejectedValue(apiError);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("error"));
    expect(result.current.queueErrorKind).toBe(kind);
  });

  it("lets a REAUTH_REQUIRED connection override a generic queue error", async () => {
    mocks.connection = {
      ...mocks.defaultConnection,
      authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
    };
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockRejectedValue(createApiError(502, "PROVIDER_SYNC_FAILED"));

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("error"));
    expect(result.current.queueErrorKind).toBe("reauth_required");
  });

  it("shows the error state when a refetch fails over cached queue data and clears it on success", async () => {
    const findSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockResolvedValueOnce(
        makePage([makeEntry(1)], { summary: makeSummary(1) }),
      );

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("ready"));

    findSpy.mockRejectedValueOnce(createApiError(429, "PROVIDER_THROTTLED"));
    await act(async () => {
      await result.current.entriesQuery.refetch();
    });

    await waitFor(() => expect(result.current.screenState).toBe("error"));
    expect(result.current.queueErrorKind).toBe("throttled");

    findSpy.mockResolvedValueOnce(
      makePage([makeEntry(1)], { summary: makeSummary(1) }),
    );
    await act(async () => {
      await result.current.retryQueue();
    });

    await waitFor(() => expect(result.current.screenState).toBe("ready"));
    expect(result.current.entriesQuery.error).toBeNull();
  });

  it("keeps rows and selection when a next page fails, then retries that page", async () => {
    const findSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockResolvedValueOnce(
        makePage([makeEntry(1)], {
          hasNextPage: true,
          totalItems: 2,
          summary: makeSummary(2),
        }),
      );

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("ready"));
    act(() => result.current.toggleGame(1));
    expect(result.current.selectedCount).toBe(1);

    findSpy.mockRejectedValueOnce(createApiError(429, "PROVIDER_THROTTLED"));
    await act(async () => {
      await result.current.entriesQuery.fetchNextPage();
    });

    await waitFor(() =>
      expect(result.current.entriesQuery.isFetchNextPageError).toBe(true),
    );
    expect(result.current.screenState).toBe("ready");
    expect(result.current.queueErrorKind).toBe("throttled");
    expect(result.current.items).toHaveLength(1);
    expect(result.current.selectedCount).toBe(1);

    findSpy.mockResolvedValueOnce(
      makePage([makeEntry(2)], {
        hasNextPage: false,
        totalItems: 2,
        summary: makeSummary(2),
      }),
    );
    await act(async () => {
      await result.current.retryQueue();
    });

    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(result.current.screenState).toBe("ready");
    expect(result.current.entriesQuery.isError).toBe(false);
    expect(result.current.selectedCount).toBe(1);
  });

  it("keeps the result view when a post-import queue refetch fails", async () => {
    vi.spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockResolvedValueOnce(
        makePage([makeEntry(1)], { summary: makeSummary(1) }),
      )
      .mockRejectedValue(createApiError(429, "PROVIDER_THROTTLED"));
    vi.spyOn(
      ImporterService,
      "importerControllerImportBatchV1",
    ).mockResolvedValue({ importedCount: 1, skippedCount: 0 } as never);

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("ready"));
    await act(async () => {
      await result.current.startImport({ mode: "all" });
    });

    await waitFor(() => expect(result.current.phase).toBe("result"));
    await waitFor(() => expect(result.current.entriesQuery.isError).toBe(true));
    expect(result.current.screenState).toBe("ready");
    expect(result.current.items).toHaveLength(1);
  });

  it("ignores overlapping queue retries while a connection sync retry is pending", async () => {
    mocks.connection = {
      ...mocks.defaultConnection,
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
    };
    let resolveSync!: () => void;
    const syncSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerRetrySyncV1")
      .mockReturnValue(
        new Promise<void>((resolve) => {
          resolveSync = resolve;
        }) as never,
      );
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockRejectedValue(createApiError(429, "PROVIDER_THROTTLED"));

    const { result } = renderHook(
      () => useImporterController({ source: "steam" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.screenState).toBe("error"));

    let firstRetry!: Promise<void>;
    let secondRetry!: Promise<void>;
    act(() => {
      firstRetry = result.current.retryQueue();
      secondRetry = result.current.retryQueue();
    });
    await waitFor(() => expect(result.current.isRetryingQueue).toBe(true));
    expect(syncSpy).toHaveBeenCalledTimes(1);

    resolveSync();
    await act(async () => {
      await Promise.all([firstRetry, secondRetry]);
    });
    expect(result.current.isRetryingQueue).toBe(false);
  });
});

describe("importerFormat", () => {
  const t = ((key: string, options?: { count?: number }) =>
    options?.count !== undefined
      ? `${key}:${options.count}`
      : key) as unknown as TFunction;

  it("formats playtime and returns null for unknown values", () => {
    expect(formatImporterPlaytime(null, t)).toBeNull();
    expect(formatImporterPlaytime(undefined, t)).toBeNull();
    expect(formatImporterPlaytime(0, t)).toBe("importer.redesign.row.hours:0");
    expect(formatImporterPlaytime(59, t)).toBe(
      "importer.redesign.row.lessThanOneHour",
    );
    expect(formatImporterPlaytime(61, t)).toBe("importer.redesign.row.hours:1");
  });

  it("formats relative dates in English and Brazilian Portuguese", () => {
    const isoDate = dayjs().subtract(2, "day").toISOString();

    expect(formatRelativeTime(isoDate, "en")).toBe("2 days ago");
    expect(formatRelativeTime(isoDate, "pt-BR")).toBe("há 2 dias");
    expect(formatRelativeTime("not-a-date")).toBeNull();
    expect(formatRelativeTime(null)).toBeNull();
  });

  it("detects private library errors with and without an error code", () => {
    expect(isPrivateLibraryError(createLibraryPrivateError())).toBe(true);
    expect(
      isPrivateLibraryError({
        status: 400,
        message: "This profile is PRIVATE",
      }),
    ).toBe(true);
    expect(isPrivateLibraryError({ status: 400, message: "Bad request" })).toBe(
      false,
    );
    expect(isPrivateLibraryError({ status: 500, message: "private" })).toBe(
      false,
    );
  });

  it("classifies importer queue errors by error code, status and connection state", () => {
    expect(
      getImporterQueueErrorKind(createApiError(409, "REAUTH_REQUIRED")),
    ).toBe("reauth_required");
    expect(
      getImporterQueueErrorKind(createApiError(429, "PROVIDER_THROTTLED")),
    ).toBe("throttled");
    expect(getImporterQueueErrorKind({ status: 429 })).toBe("throttled");
    expect(
      getImporterQueueErrorKind(createApiError(503, "PROVIDER_UNAVAILABLE")),
    ).toBe("unavailable");
    expect(getImporterQueueErrorKind({ status: 503 })).toBe("unavailable");
    expect(
      getImporterQueueErrorKind(createApiError(502, "PROVIDER_SYNC_FAILED")),
    ).toBe("generic");
    expect(getImporterQueueErrorKind({ status: 500 })).toBe("generic");
    expect(getImporterQueueErrorKind(new Error("boom"))).toBe("generic");
    expect(getImporterQueueErrorKind(null)).toBe("generic");

    expect(
      getImporterQueueErrorKind(createApiError(500), {
        authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
      } as OwnUserConnectionDto),
    ).toBe("reauth_required");
    expect(
      getImporterQueueErrorKind(createApiError(500), {
        authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
        lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.REAUTH_REQUIRED,
      } as OwnUserConnectionDto),
    ).toBe("reauth_required");
    expect(
      getImporterQueueErrorKind(createApiError(500), {
        authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
        lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
      } as OwnUserConnectionDto),
    ).toBe("generic");
  });

  it("maps queue error categories to shared copy keys", () => {
    expect(getImporterQueueErrorCopyKey("reauth_required")).toBe(
      "importer.redesign.errorState.reauthRequired",
    );
    expect(getImporterQueueErrorCopyKey("throttled")).toBe(
      "importer.redesign.errorState.throttled",
    );
    expect(getImporterQueueErrorCopyKey("unavailable")).toBe(
      "importer.redesign.errorState.unavailable",
    );
    expect(getImporterQueueErrorCopyKey("generic")).toBe(
      "importer.redesign.errorState.generic",
    );
  });
});
