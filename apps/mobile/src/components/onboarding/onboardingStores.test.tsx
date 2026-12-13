// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  FindAvailableConnectionsResponseDto,
  OwnUserConnectionDto,
  UserConnectionDto,
} from "@repo/wrapper/server";
import {
  getStoreState,
  isStoreImportable,
  shouldStartImport,
} from "../../../../../packages/ui/src/components/onboarding/stores/useOnboardingStores";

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
