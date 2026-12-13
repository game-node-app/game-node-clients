// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FindAvailableConnectionsResponseDto,
  OwnUserConnectionDto,
  UserConnectionDto,
} from "@repo/wrapper/server";
import {
  getStoreState,
  isStoreImportable,
  requiresReauth,
  shouldStartImport,
  type StoreConnectionRow,
} from "../../../../../packages/ui/src/components/onboarding/stores/useOnboardingStores";
import { useStoreRowLabels } from "../../../../../packages/ui/src/components/onboarding/stores/useStoreRowLabels";

// The row copy is chosen from the state; the keys themselves are asserted.
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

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
