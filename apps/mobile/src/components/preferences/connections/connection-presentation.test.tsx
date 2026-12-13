// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UserConnectionDto, OwnUserConnectionDto } from "@repo/wrapper/server";
import PreferencesConnectionsItems from "./PreferencesConnectionsItems";
import { ProfileUserInfoConnections } from "../../../../../../packages/ui/src/components/profile/view/ProfileUserInfoConnections";
import {
  getConnectionSyncFailureMessageKey,
  isConnectionReauthRequired,
  isConnectionSyncFailed,
} from "../../../../../../packages/ui/src/components/connections/util/connectionSyncState";

vi.mock("./PreferencesConnectionItem", () => ({
  default: ({ type }: { type: string }) => <span>{type}</span>,
}));
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock(
  "../../../../../../packages/ui/src/components/connections/hooks/useUserConnections",
  () => ({
    useUserConnections: () => ({
      data: [
        { type: "gog", sourceUserId: "123456", profileUserId: "user" },
        { type: "amazongames", sourceUserId: "amzn-1", profileUserId: "user" },
      ],
    }),
  }),
);
beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});
afterEach(cleanup);
it("includes every generated connection in mobile preferences", () => {
  render(<PreferencesConnectionsItems />);
  for (const type of Object.values(UserConnectionDto.type))
    expect(screen.getByText(type)).toBeTruthy();
});
it("renders GOG and Amazon Games profile icons without external links", () => {
  render(
    <MantineProvider>
      <ProfileUserInfoConnections userId="user" />
    </MantineProvider>,
  );
  const srcs = screen
    .getAllByRole("img", { hidden: true })
    .map((img) => img.getAttribute("src"));
  expect(srcs).toEqual(
    expect.arrayContaining([
      expect.stringContaining("/v1/public/icons/gog.png"),
      expect.stringContaining("/v1/public/icons/amazongames.png"),
    ]),
  );
  expect(screen.queryByRole("link")).toBeNull();
});

describe("connection sync state", () => {
  function connection(
    overrides: Partial<OwnUserConnectionDto> = {},
  ): OwnUserConnectionDto {
    return {
      id: 1,
      type: OwnUserConnectionDto.type.STEAM,
      sourceUserId: "steam-1",
      sourceUsername: "cassio",
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      isImporterViable: true,
      isImporterWatchViable: false,
      isPlaytimeImportViable: true,
      isAchievementImportViable: true,
      isAutoImportEnabled: false,
      autoImportCollection: null,
      autoImportCollectionId: null,
      profileUserId: "user",
      ...overrides,
    };
  }

  it("treats only the failure outcomes as a failed sync", () => {
    expect(isConnectionSyncFailed(undefined)).toBe(false);
    expect(isConnectionSyncFailed(connection())).toBe(false);
    expect(
      isConnectionSyncFailed(
        connection({
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.COMPLETE,
        }),
      ),
    ).toBe(false);
    for (const outcome of [
      OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
      OwnUserConnectionDto.lastSyncOutcome.THROTTLED,
      OwnUserConnectionDto.lastSyncOutcome.INCOMPLETE,
      OwnUserConnectionDto.lastSyncOutcome.FAILED,
    ]) {
      expect(
        isConnectionSyncFailed(connection({ lastSyncOutcome: outcome })),
      ).toBe(true);
    }
  });

  it("asks for a reconnect instead of a retry once the login expired", () => {
    const expired = connection({
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.REAUTH_REQUIRED,
    });

    expect(isConnectionReauthRequired(expired)).toBe(true);
    expect(isConnectionSyncFailed(expired)).toBe(false);
    expect(
      isConnectionReauthRequired(
        connection({
          authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
        }),
      ),
    ).toBe(true);
  });

  it("picks the message key from the store and the outcome", () => {
    expect(
      getConnectionSyncFailureMessageKey(
        UserConnectionDto.type.STEAM,
        OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
      ),
    ).toBe("onboarding.stores.syncFailed.steamPrivate");
    expect(
      getConnectionSyncFailureMessageKey(
        UserConnectionDto.type.PSN,
        OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
      ),
    ).toBe("onboarding.stores.syncFailed.unavailable");
    expect(
      getConnectionSyncFailureMessageKey(
        UserConnectionDto.type.XBOX,
        OwnUserConnectionDto.lastSyncOutcome.THROTTLED,
      ),
    ).toBe("onboarding.stores.syncFailed.throttled");
    expect(
      getConnectionSyncFailureMessageKey(
        UserConnectionDto.type.XBOX,
        OwnUserConnectionDto.lastSyncOutcome.INCOMPLETE,
      ),
    ).toBe("onboarding.stores.syncFailed.generic");
  });
});
