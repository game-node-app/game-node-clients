// @vitest-environment jsdom
import React from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ConnectionsService,
  FindAvailableConnectionsResponseDto,
  ImporterBatchImportResponseDto,
  ImporterService,
  OwnUserConnectionDto,
  UserConnectionDto,
} from "@repo/wrapper/server";
import {
  getStorePrivacyUrl,
  getStoreState,
  isStoreImportable,
  requiresReauth,
  shouldStartImport,
  useOnboardingStores,
  type StoreConnectionRow,
} from "../../../../../packages/ui/src/components/onboarding/stores/useOnboardingStores";
import { useStoreRowLabels } from "../../../../../packages/ui/src/components/onboarding/stores/useStoreRowLabels";
import { setAnalyticsSink } from "../../../../../packages/ui/src/util/analytics";

// The row copy is chosen from the state; the keys themselves are asserted.
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@mantine/notifications", () => ({
  notifications: {
    show: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "test-user-id" }),
);

function connection(
  overrides: Partial<OwnUserConnectionDto> = {},
): OwnUserConnectionDto {
  return {
    id: 1,
    type: UserConnectionDto.type.STEAM,
    profileUserId: "user-1",
    sourceUserId: "steam-1",
    sourceUsername: "cassio",
    authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
    isImporterViable: true,
    isImporterWatchViable: true,
    isPlaytimeImportViable: true,
    isAchievementImportViable: true,
    isAutoImportEnabled: false,
    autoImportCollection: null,
    autoImportCollectionId: null,
    lastSyncedAt: "2026-01-01T00:00:00.000Z",
    unprocessedCount: 0,
    ...overrides,
  };
}

function provider(
  overrides: Partial<FindAvailableConnectionsResponseDto> = {},
): FindAvailableConnectionsResponseDto {
  return {
    name: "Steam",
    type: FindAvailableConnectionsResponseDto.type.STEAM,
    authMode: FindAvailableConnectionsResponseDto.authMode.PUBLIC_IDENTIFIER,
    isImporterViable: true,
    isImporterWatchViable: true,
    isPlaytimeImportViable: true,
    isAchievementImportViable: true,
    iconName: "steam",
    ...overrides,
  };
}

describe("getStoreState", () => {
  it("is available without a connection", () => {
    expect(getStoreState(undefined)).toBe("available");
  });

  it("is syncing while the first sync has not completed", () => {
    expect(getStoreState(connection({ lastSyncedAt: null }))).toBe("syncing");
    expect(getStoreState(connection({ lastSyncedAt: undefined }))).toBe(
      "syncing",
    );
  });

  it("is connected once a sync succeeded", () => {
    expect(getStoreState(connection())).toBe("connected");
  });

  it("does not wait for a sync on a store that cannot import", () => {
    expect(
      getStoreState(
        connection({ lastSyncedAt: null, isImporterViable: false }),
      ),
    ).toBe("connected");
  });

  it("reports a connection that needs to be authenticated again as error", () => {
    expect(
      getStoreState(
        connection({
          authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
        }),
      ),
    ).toBe("error");
  });

  it("does not stay on syncing when the first sync failed", () => {
    const failures = [
      OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
      OwnUserConnectionDto.lastSyncOutcome.THROTTLED,
      OwnUserConnectionDto.lastSyncOutcome.INCOMPLETE,
      OwnUserConnectionDto.lastSyncOutcome.FAILED,
    ];

    for (const lastSyncOutcome of failures) {
      expect(
        getStoreState(connection({ lastSyncedAt: null, lastSyncOutcome })),
      ).toBe("error");
    }
  });

  it("reports a sync that expired the login as error even after an earlier sync", () => {
    expect(
      getStoreState(
        connection({
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.REAUTH_REQUIRED,
        }),
      ),
    ).toBe("error");
  });

  it("keeps syncing while the outcome is still unknown", () => {
    expect(
      getStoreState(
        connection({
          lastSyncedAt: null,
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNKNOWN,
        }),
      ),
    ).toBe("syncing");
  });

  it("falls back to connected when polling gave up without an answer", () => {
    expect(
      getStoreState(
        connection({
          lastSyncedAt: null,
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNKNOWN,
        }),
        { isPollingSuspended: true },
      ),
    ).toBe("connected");
  });

  it("keeps a failed sync an error when polling gave up", () => {
    expect(
      getStoreState(
        connection({
          lastSyncedAt: null,
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
        }),
        { isPollingSuspended: true },
      ),
    ).toBe("error");
  });
});

describe("requiresReauth", () => {
  it("is true for a connection whose login expired", () => {
    expect(requiresReauth(undefined)).toBe(false);
    expect(requiresReauth(connection())).toBe(false);
    expect(
      requiresReauth(
        connection({
          authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
        }),
      ),
    ).toBe(true);
    expect(
      requiresReauth(
        connection({
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.REAUTH_REQUIRED,
        }),
      ),
    ).toBe(true);
  });
});

describe("isStoreImportable", () => {
  it("needs a connected, importer viable store", () => {
    expect(
      isStoreImportable({ connection: connection(), provider: provider() }),
    ).toBe(true);
    expect(
      isStoreImportable({
        connection: connection(),
        provider: provider({ isImporterViable: false }),
      }),
    ).toBe(false);
    expect(
      isStoreImportable({ connection: undefined, provider: provider() }),
    ).toBe(false);
    expect(
      isStoreImportable({
        connection: connection({
          authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
        }),
        provider: provider(),
      }),
    ).toBe(false);
  });

  it("does not import from a store whose first sync failed", () => {
    expect(
      isStoreImportable({
        connection: connection({
          lastSyncedAt: null,
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
        }),
        provider: provider(),
      }),
    ).toBe(false);
  });
});

describe("shouldStartImport", () => {
  it("starts a first import of a connected store", () => {
    const store = {
      connection: connection({ lastSyncedAt: null }),
      provider: provider(),
    };

    expect(shouldStartImport(store, [])).toBe(true);
  });

  it("imports the games still waiting after an earlier sync", () => {
    const store = {
      connection: connection({ unprocessedCount: 12 }),
      provider: provider(),
    };

    expect(shouldStartImport(store, [])).toBe(true);
  });

  it("does not re-import a store this flow already imported", () => {
    const store = {
      connection: connection({ unprocessedCount: 12 }),
      provider: provider(),
    };

    expect(shouldStartImport(store, [UserConnectionDto.type.STEAM])).toBe(
      false,
    );
  });

  it("does nothing once everything was imported", () => {
    expect(
      shouldStartImport(
        {
          connection: connection({ unprocessedCount: 0 }),
          provider: provider(),
        },
        [],
      ),
    ).toBe(false);
  });

  it("never imports from a store that is not offerable", () => {
    expect(
      shouldStartImport({ connection: undefined, provider: provider() }, []),
    ).toBe(false);
  });
});

function row(overrides: Partial<StoreConnectionRow> = {}): StoreConnectionRow {
  return {
    type: UserConnectionDto.type.STEAM,
    name: "Steam",
    provider: provider(),
    connection: connection(),
    state: "connected",
    ...overrides,
  };
}

describe("getStorePrivacyUrl", () => {
  const failed = (
    lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome,
    type = UserConnectionDto.type.STEAM,
  ) =>
    getStorePrivacyUrl(
      row({
        type,
        state: "error",
        connection: connection({ type, lastSyncedAt: null, lastSyncOutcome }),
      }),
    );
  const { lastSyncOutcome } = OwnUserConnectionDto;

  it("offers the privacy page of a store that refused the library", () => {
    expect(failed(lastSyncOutcome.UNAVAILABLE)).toBe(
      "https://steamcommunity.com/profiles/steam-1/edit/settings",
    );
    expect(
      failed(lastSyncOutcome.UNAVAILABLE, UserConnectionDto.type.PSN),
    ).toBe("https://www.playstation.com/acct/privacy");
  });

  it("offers nothing when privacy is not the problem", () => {
    expect(failed(lastSyncOutcome.THROTTLED)).toBeNull();
    expect(failed(lastSyncOutcome.FAILED)).toBeNull();
    expect(failed(lastSyncOutcome.REAUTH_REQUIRED)).toBeNull();
    expect(
      failed(lastSyncOutcome.UNAVAILABLE, UserConnectionDto.type.GOG),
    ).toBeNull();
    expect(getStorePrivacyUrl(row())).toBeNull();
  });
});

describe("useStoreRowLabels", () => {
  afterEach(cleanup);

  function describeRow(rowToDescribe: StoreConnectionRow) {
    return renderHook(() => useStoreRowLabels()).result.current.describe(
      rowToDescribe,
    );
  }

  it("explains a first sync that failed because the Steam details are private", () => {
    expect(
      describeRow(
        row({
          state: "error",
          connection: connection({
            lastSyncedAt: null,
            lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
          }),
        }),
      ),
    ).toBe("onboarding.stores.syncFailed.steamPrivate");
  });

  it("explains an unavailable library of another store", () => {
    expect(
      describeRow(
        row({
          type: UserConnectionDto.type.PSN,
          state: "error",
          connection: connection({
            type: UserConnectionDto.type.PSN,
            lastSyncedAt: null,
            lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
          }),
        }),
      ),
    ).toBe("onboarding.stores.syncFailed.unavailable");
  });

  it("explains a store that is rate-limiting the sync", () => {
    expect(
      describeRow(
        row({
          state: "error",
          connection: connection({
            lastSyncedAt: null,
            lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.THROTTLED,
          }),
        }),
      ),
    ).toBe("onboarding.stores.syncFailed.throttled");
  });

  it("falls back to a generic sync failure", () => {
    expect(
      describeRow(
        row({
          state: "error",
          connection: connection({
            lastSyncedAt: null,
            lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
          }),
        }),
      ),
    ).toBe("onboarding.stores.syncFailed.generic");
  });

  it("asks for a new login when the connection expired", () => {
    expect(
      describeRow(
        row({
          state: "error",
          connection: connection({
            authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
          }),
        }),
      ),
    ).toBe("preferences.statuses.reauthRequired");
  });

  it("says the import continues in the background once polling gave up", () => {
    expect(
      describeRow(
        row({
          connection: connection({
            lastSyncedAt: null,
            lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNKNOWN,
          }),
        }),
      ),
    ).toBe("onboarding.stores.syncingInBackground");
  });

  it("counts the games waiting to import of a synced store", () => {
    expect(
      describeRow(row({ connection: connection({ unprocessedCount: 7 }) })),
    ).toBe("onboarding.stores.pendingGames");
  });
});

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

describe("useOnboardingStores - import analytics", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    setAnalyticsSink(null);
  });

  function mockConnections() {
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindAvailableConnectionsV1",
    ).mockResolvedValue([]);
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnV1",
    ).mockResolvedValue([]);
  }

  it("emits one success or failure event per settled store type", async () => {
    mockConnections();
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockResolvedValueOnce({ importedCount: 5, skippedCount: 0 })
      .mockRejectedValueOnce(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result } = renderHook(() => useOnboardingStores(), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.startImports([
        UserConnectionDto.type.STEAM,
        UserConnectionDto.type.PSN,
      ]);
    });

    expect(importSpy).toHaveBeenNthCalledWith(1, "steam", { importAll: true });
    expect(importSpy).toHaveBeenNthCalledWith(2, "psn", { importAll: true });
    expect(sink).toHaveBeenCalledTimes(2);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "steam",
        surface: "onboarding",
        outcome: "success",
        requested_count: null,
        imported_count: 5,
      },
      expect.any(Date),
    );
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "psn",
        surface: "onboarding",
        outcome: "failed",
        requested_count: null,
        imported_count: 0,
      },
      expect.any(Date),
    );
  });

  it("reads as syncing from the retry until the next outcome", async () => {
    const own = (lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome) => [
      connection({ lastSyncedAt: null, lastSyncOutcome }),
    ];
    const { UNAVAILABLE, UNKNOWN } = OwnUserConnectionDto.lastSyncOutcome;
    mockConnections();
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindAvailableConnectionsV1",
    ).mockResolvedValue([provider()]);
    const ownSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerFindOwnV1")
      .mockResolvedValue(own(UNAVAILABLE));
    let answer!: () => void;
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerRetrySyncV1",
    ).mockImplementation(
      () => new Promise<void>((resolve) => (answer = resolve)) as never,
    );

    const { result } = renderHook(() => useOnboardingStores(), {
      wrapper: createWrapper(),
    });
    const state = () => result.current.primaryStores[0]?.state;
    await waitFor(() => expect(state()).toBe("error"));

    let retry!: Promise<void>;
    act(() => {
      retry = result.current.retrySync(UserConnectionDto.type.STEAM);
    });
    expect(state()).toBe("syncing");

    ownSpy.mockResolvedValue(own(UNKNOWN));
    await act(async () => {
      answer();
      await retry;
    });
    expect(state()).toBe("syncing");

    ownSpy.mockResolvedValue(own(UNAVAILABLE));
    await act(async () => {
      result.current.refetch();
    });
    await waitFor(() => expect(state()).toBe("error"));
  });

  it("emits the event even after the user leaves the step", async () => {
    mockConnections();
    let resolveImport!: (value: ImporterBatchImportResponseDto) => void;
    const pending = new Promise<ImporterBatchImportResponseDto>((resolve) => {
      resolveImport = resolve;
    });
    vi.spyOn(
      ImporterService,
      "importerControllerImportBatchV1",
    ).mockImplementation(() => pending as never);

    const sink = vi.fn();
    setAnalyticsSink(sink);

    const { result, unmount } = renderHook(() => useOnboardingStores(), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let importPromise!: Promise<void>;
    act(() => {
      importPromise = result.current.startImports([
        UserConnectionDto.type.XBOX,
      ]);
    });
    unmount();

    expect(sink).not.toHaveBeenCalled();

    await act(async () => {
      resolveImport({ importedCount: 4, skippedCount: 0 });
      await importPromise;
    });

    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledWith(
      "import_finished",
      {
        source: "xbox",
        surface: "onboarding",
        outcome: "success",
        requested_count: null,
        imported_count: 4,
      },
      expect.any(Date),
    );
  });
});
