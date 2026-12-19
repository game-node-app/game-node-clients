import { isValidElement } from "react";
// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import {
  ApiError,
  ConnectionsService,
  OwnUserConnectionDto,
  UserConnectionDto,
} from "@repo/wrapper/server";
import { UIProvider } from "@repo/ui";
import { ImporterPlatform } from "../../../../../../packages/ui/src/components/importer/view/ImporterPlatform";
import { PreferencesConnectionItem as WebPreferencesConnectionItem } from "../../../../../../packages/ui/src/components/preferences/handlers/connections/PreferencesConnectionItem";
import MobilePreferencesConnectionItem from "./PreferencesConnectionItem";
import AppUrlListener from "../../general/AppUrlListener";
import {
  getCommonRoutes,
  getPreferencesCategoryPath,
} from "../../../pages/routes/getCommonRoutes";
import enTranslations from "../../../../../../packages/locales/src/translations/json/en.json";

const mocks = vi.hoisted(() => ({
  ownConnection: {
    data: undefined as OwnUserConnectionDto | undefined,
    error: null as Error | null,
    isLoading: false,
  },
  available: {
    data: [] as Array<Record<string, unknown>>,
    isLoading: false,
    isError: false,
    error: null as Error | null,
  },
  push: vi.fn(),
  addListener: vi.fn(),
  removeListener: vi.fn(),
  closeBrowser: vi.fn(),
}));

vi.mock(
  "../../../../../../packages/ui/src/components/connections/hooks/useOwnUserConnectionByType",
  () => ({
    useOwnUserConnectionByType: () => mocks.ownConnection,
  }),
);

vi.mock(
  "../../../../../../packages/ui/src/components/connections/hooks/useAvailableConnections",
  () => ({
    useAvailableConnections: () => mocks.available,
  }),
);

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "test-user-id" }),
);

vi.mock("@capacitor/app", () => ({
  App: {
    addListener: mocks.addListener,
    getLaunchUrl: vi.fn(async () => undefined),
  },
}));
vi.mock("@capacitor/browser", () => ({
  Browser: { close: mocks.closeBrowser },
}));
vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );
  return {
    ...actual,
    useHistory: () => ({ push: mocks.push }),
  };
});

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      const parts = key.split(".");
      let val: unknown = enTranslations;
      for (const p of parts) {
        val =
          typeof val === "object" && val !== null
            ? (val as Record<string, unknown>)[p]
            : undefined;
      }
      if (typeof val === "string") {
        return val.replace(/\{\{(\w+)\}\}/g, (_, k) =>
          String(options?.[k] ?? `{{${k}}}`),
        );
      }
      return key;
    },
    i18n: { language: "en" },
  }),
}));

const MockLink = ({
  children,
  ...props
}: import("react").ComponentProps<"a">) => <a {...props}>{children}</a>;

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function renderWithProviders(
  ui: React.ReactElement,
  hooks: Partial<import("@repo/ui").UIHookRegistry> = {},
) {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={createTestQueryClient()}>
        <MantineProvider>
          <UIProvider
            presenters={{ Link: MockLink }}
            hooks={hooks as unknown as import("@repo/ui").UIHookRegistry}
          >
            {ui}
          </UIProvider>
        </MantineProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.ownConnection.data = undefined;
  mocks.ownConnection.error = null;
  mocks.ownConnection.isLoading = false;
  mocks.available.data = [];
  mocks.available.isLoading = false;
  mocks.available.isError = false;
  mocks.available.error = null;
  mocks.push.mockResolvedValue(undefined);
  mocks.addListener.mockResolvedValue({ remove: mocks.removeListener });
  mocks.closeBrowser.mockResolvedValue(undefined);

  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Task 4.1: ImporterPlatform", () => {
  it("renders positive unprocessedCount and formatted lastSyncedAt", () => {
    const conn: OwnUserConnectionDto = {
      id: 1,
      type: OwnUserConnectionDto.type.STEAM,
      sourceUserId: "steam-1",
      sourceUsername: "GamerOne",
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      isImporterViable: true,
      isImporterWatchViable: false,
      isPlaytimeImportViable: true,
      isAchievementImportViable: true,
      isAutoImportEnabled: false,
      autoImportCollection: null,
      autoImportCollectionId: null,
      profileUserId: "u1",
      unprocessedCount: 15,
      lastSyncedAt: "2026-10-25T14:30:00Z",
    };

    renderWithProviders(
      <ImporterPlatform
        type={conn.type as unknown as UserConnectionDto.type}
        connection={conn}
      />,
    );

    expect(screen.getByText("15 games available")).toBeTruthy();
    expect(screen.getByText(/Last synced/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Import" })).toBeTruthy();
    expect(screen.queryByText(/Reconnection required/i)).toBeNull();
  });

  it("renders zero count without fake sync date when lastSyncedAt is null", () => {
    const conn: OwnUserConnectionDto = {
      id: 2,
      type: OwnUserConnectionDto.type.XBOX,
      sourceUserId: "xbox-1",
      sourceUsername: "XboxUser",
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      isImporterViable: true,
      isImporterWatchViable: false,
      isPlaytimeImportViable: true,
      isAchievementImportViable: true,
      isAutoImportEnabled: false,
      autoImportCollection: null,
      autoImportCollectionId: null,
      profileUserId: "u1",
      unprocessedCount: 0,
      lastSyncedAt: null,
    };

    renderWithProviders(
      <ImporterPlatform
        type={conn.type as unknown as UserConnectionDto.type}
        connection={conn}
      />,
    );

    expect(screen.getByText("All caught up (0 pending)")).toBeTruthy();
    expect(screen.queryByText(/Last synced/i)).toBeNull();
  });

  it("omits count badge when unprocessedCount is undefined", () => {
    const conn: OwnUserConnectionDto = {
      id: 3,
      type: OwnUserConnectionDto.type.PSN,
      sourceUserId: "psn-1",
      sourceUsername: "PsnUser",
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      isImporterViable: true,
      isImporterWatchViable: false,
      isPlaytimeImportViable: true,
      isAchievementImportViable: true,
      isAutoImportEnabled: false,
      autoImportCollection: null,
      autoImportCollectionId: null,
      profileUserId: "u1",
      unprocessedCount: undefined,
      lastSyncedAt: null,
    };

    renderWithProviders(
      <ImporterPlatform
        type={conn.type as unknown as UserConnectionDto.type}
        connection={conn}
      />,
    );

    expect(screen.queryByText(/games available/i)).toBeNull();
    expect(screen.queryByText(/pending/i)).toBeNull();
  });

  it("renders reauthRequired badge and Reconnect button when authStatus is REAUTH_REQUIRED", () => {
    const conn: OwnUserConnectionDto = {
      id: 4,
      type: OwnUserConnectionDto.type.STEAM,
      sourceUserId: "steam-4",
      sourceUsername: "GamerExpired",
      authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
      isImporterViable: true,
      isImporterWatchViable: false,
      isPlaytimeImportViable: true,
      isAchievementImportViable: true,
      isAutoImportEnabled: false,
      autoImportCollection: null,
      autoImportCollectionId: null,
      profileUserId: "u1",
      unprocessedCount: 5,
      lastSyncedAt: "2026-10-20T10:00:00Z",
    };

    renderWithProviders(
      <ImporterPlatform
        type={conn.type as unknown as UserConnectionDto.type}
        connection={conn}
      />,
    );

    expect(screen.getByText("Reconnection required")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reconnect" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Import" })).toBeNull();
  });

  it("renders an importable platform without a connection and offers setup in place", async () => {
    renderWithProviders(<ImporterPlatform type={UserConnectionDto.type.GOG} />);

    expect(screen.getByText("GOG")).toBeTruthy();
    expect(screen.getByText("Not connected")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Import" })).toBeNull();
    expect(screen.queryByText(/Last synced/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    expect(await screen.findByText("Set up connection")).toBeTruthy();
  });

  it("mobile ImporterPlatform uses the injected openExternalUrl for redirect connect", async () => {
    const openExternalUrl = vi.fn(async () => {});
    mocks.available.data = [
      {
        name: "Steam",
        type: "steam",
        authMode: "redirect",
        isImporterViable: true,
        isImporterWatchViable: false,
        isPlaytimeImportViable: true,
        isAchievementImportViable: true,
        iconName: "steam",
      },
    ];
    const initAuthSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerInitRedirectAuthV1")
      .mockResolvedValue({
        authorizationUrl: "https://steam.example/authorize",
        state: "state-1",
      });

    renderWithProviders(
      <ImporterPlatform type={UserConnectionDto.type.STEAM} />,
      { openExternalUrl },
    );

    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(await screen.findByText("Set up connection")).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: "Connect with Steam" }),
    );

    await waitFor(() => {
      expect(initAuthSpy).toHaveBeenCalledWith(
        "steam",
        expect.objectContaining({ isAutoImportEnabled: false }),
      );
      expect(openExternalUrl).toHaveBeenCalledWith(
        "https://steam.example/authorize",
      );
    });
  });

  it("mobile ImporterPlatform uses the injected openExternalUrl for delegated sign-in", async () => {
    const openExternalUrl = vi.fn(async () => {});
    mocks.available.data = [
      {
        name: "Epic Games",
        type: "epicgames",
        authMode: "delegated_code",
        isImporterViable: true,
        isImporterWatchViable: false,
        isPlaytimeImportViable: true,
        isAchievementImportViable: false,
        iconName: "epicgames",
      },
    ];
    const initAuthSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerInitRedirectAuthV1")
      .mockResolvedValue({
        authorizationUrl: "https://epic.example/authorize",
        state: "state-1",
      });

    renderWithProviders(
      <ImporterPlatform type={UserConnectionDto.type.EPICGAMES} />,
      { openExternalUrl },
    );

    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(await screen.findByText("Set up connection")).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Continue" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Open Epic Games sign-in",
      }),
    );

    await waitFor(() => {
      expect(initAuthSpy).toHaveBeenCalledWith(
        "epicgames",
        expect.objectContaining({ isAutoImportEnabled: false }),
      );
      expect(openExternalUrl).toHaveBeenCalledWith(
        "https://epic.example/authorize",
      );
    });
  });
});

describe("Task 4.2 & 4.3: PreferencesConnectionItem (Web & Mobile)", () => {
  it("Web: displays username, status, Configure button, and Import games CTA for eligible connected account", () => {
    mocks.ownConnection.data = {
      id: 1,
      type: OwnUserConnectionDto.type.STEAM,
      sourceUserId: "steam-1",
      sourceUsername: "SteamMaster",
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      isImporterViable: true,
      isImporterWatchViable: false,
      isPlaytimeImportViable: true,
      isAchievementImportViable: true,
      isAutoImportEnabled: false,
      autoImportCollection: null,
      autoImportCollectionId: null,
      profileUserId: "u1",
    };

    renderWithProviders(
      <WebPreferencesConnectionItem type={UserConnectionDto.type.STEAM} />,
    );

    expect(screen.getByText("SteamMaster")).toBeTruthy();
    expect(screen.getByText("Connected")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Configure" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Import games" })).toBeTruthy();
  });

  it.each([
    UserConnectionDto.type.XBOX,
    UserConnectionDto.type.GOG,
    UserConnectionDto.type.AMAZONGAMES,
  ])(
    "Mobile: displays username, status, Configure button, and Import games CTA for eligible connected account",
    (type) => {
      mocks.ownConnection.data = {
        id: 2,
        type: type as unknown as OwnUserConnectionDto.type,
        sourceUserId: "xbox-1",
        sourceUsername: "XboxChampion",
        authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
        isImporterViable: true,
        isImporterWatchViable: false,
        isPlaytimeImportViable: true,
        isAchievementImportViable: true,
        isAutoImportEnabled: false,
        autoImportCollection: null,
        autoImportCollectionId: null,
        profileUserId: "u1",
      };

      renderWithProviders(<MobilePreferencesConnectionItem type={type} />);

      expect(screen.getByText("XboxChampion")).toBeTruthy();
      expect(screen.getByText("Connected")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Configure" })).toBeTruthy();
      // Mobile renders the importer CTA as a router link, not a nested button.
      expect(
        screen.getByRole("link", { name: "Import games" }).getAttribute("href"),
      ).toBe(`/home/importer/${type}`);
    },
  );

  it.each([
    UserConnectionDto.type.STEAM,
    UserConnectionDto.type.GOG,
    UserConnectionDto.type.AMAZONGAMES,
  ])(
    "shows Reconnect button and no Import games CTA when REAUTH_REQUIRED",
    (type) => {
      mocks.ownConnection.data = {
        id: 3,
        type: type as unknown as OwnUserConnectionDto.type,
        sourceUserId: "steam-3",
        sourceUsername: "NeedsAuth",
        authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
        isImporterViable: true,
        isImporterWatchViable: false,
        isPlaytimeImportViable: true,
        isAchievementImportViable: true,
        isAutoImportEnabled: false,
        autoImportCollection: null,
        autoImportCollectionId: null,
        profileUserId: "u1",
      };

      renderWithProviders(<MobilePreferencesConnectionItem type={type} />);

      expect(screen.getByText("Reconnect required")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Reconnect" })).toBeTruthy();
      expect(screen.queryByRole("link", { name: "Import games" })).toBeNull();
    },
  );

  it("shows lookup error message and does not confirm disconnection when query fails with 500", () => {
    mocks.ownConnection.data = undefined;
    mocks.ownConnection.error = new ApiError(
      { method: "GET", url: "/v1/connections/own/steam" },
      {
        url: "",
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
        body: { message: "Internal DB error" },
      },
      "Internal DB error",
    );

    renderWithProviders(
      <WebPreferencesConnectionItem type={UserConnectionDto.type.STEAM} />,
    );

    expect(screen.getByText("Internal DB error")).toBeTruthy();
    expect(screen.queryByText("Not connected")).toBeNull();
  });
});

describe("Failed sync display and retry", () => {
  function connection(
    overrides: Partial<OwnUserConnectionDto> = {},
  ): OwnUserConnectionDto {
    return {
      id: 10,
      type: OwnUserConnectionDto.type.STEAM,
      sourceUserId: "steam-10",
      sourceUsername: "SyncBroken",
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      isImporterViable: true,
      isImporterWatchViable: false,
      isPlaytimeImportViable: true,
      isAchievementImportViable: true,
      isAutoImportEnabled: false,
      autoImportCollection: null,
      autoImportCollectionId: null,
      profileUserId: "u1",
      unprocessedCount: 4,
      lastSyncedAt: "2026-10-20T10:00:00Z",
      ...overrides,
    };
  }

  it("ImporterPlatform: explains a failed sync and offers Retry instead of Import", async () => {
    const retrySpy = vi
      .spyOn(ConnectionsService, "connectionsControllerRetrySyncV1")
      .mockResolvedValue(undefined as never);

    renderWithProviders(
      <ImporterPlatform
        type={UserConnectionDto.type.STEAM}
        connection={connection({
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
        })}
      />,
    );

    expect(screen.getByText("Could not sync your library")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Import" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() =>
      expect(retrySpy).toHaveBeenCalledWith(UserConnectionDto.type.STEAM),
    );
  });

  it("ImporterPlatform: a private Steam library explains the privacy, not a generic failure", () => {
    renderWithProviders(
      <ImporterPlatform
        type={UserConnectionDto.type.STEAM}
        connection={connection({
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.UNAVAILABLE,
        })}
      />,
    );

    expect(
      screen.getByText("Your Steam game details are private"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("Web PreferencesConnectionItem: shows the failure message and retries the sync", async () => {
    const retrySpy = vi
      .spyOn(ConnectionsService, "connectionsControllerRetrySyncV1")
      .mockResolvedValue(undefined as never);

    mocks.ownConnection.data = connection({
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.THROTTLED,
    });

    renderWithProviders(
      <WebPreferencesConnectionItem type={UserConnectionDto.type.STEAM} />,
    );

    expect(
      screen.getByText(
        "Store is temporarily rate-limiting. Try again in a moment.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Connected")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() =>
      expect(retrySpy).toHaveBeenCalledWith(UserConnectionDto.type.STEAM),
    );
  });

  it("Web PreferencesConnectionItem: an expired connection asks to reconnect instead of retrying", () => {
    mocks.ownConnection.data = connection({
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.REAUTH_REQUIRED,
    });

    renderWithProviders(
      <WebPreferencesConnectionItem type={UserConnectionDto.type.STEAM} />,
    );

    expect(screen.getByText("Reconnect required")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reconnect" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("Mobile PreferencesConnectionItem: shows the failure message and retries the sync", async () => {
    const retrySpy = vi
      .spyOn(ConnectionsService, "connectionsControllerRetrySyncV1")
      .mockResolvedValue(undefined as never);

    mocks.ownConnection.data = connection({
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
    });

    renderWithProviders(
      <MobilePreferencesConnectionItem type={UserConnectionDto.type.STEAM} />,
    );

    expect(screen.getByText("Could not sync your library")).toBeTruthy();
    expect(screen.queryByText("Connected")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() =>
      expect(retrySpy).toHaveBeenCalledWith(UserConnectionDto.type.STEAM),
    );
  });
});

describe("Task 5.1 & 5.2: Navigation and deep linking", () => {
  it("Task 5.1: registers preferences category route before generic preferences route", () => {
    const routes = getCommonRoutes("/home");
    const categoryRoute = routes.find(
      (r) =>
        isValidElement<{ path?: string }>(r) &&
        r.props.path === getPreferencesCategoryPath("/home"),
    );
    const genericRoute = routes.find(
      (r) =>
        isValidElement<{ path?: string }>(r) &&
        r.props.path === "/home/preferences",
    );

    expect(categoryRoute).toBeTruthy();
    expect(genericRoute).toBeTruthy();

    const categoryIdx = routes.indexOf(categoryRoute);
    const genericIdx = routes.indexOf(genericRoute);
    expect(categoryIdx).toBeLessThan(genericIdx);
  });

  it("Task 5.2: navigates in active tab when callback deep link arrives outside home", async () => {
    // Set active tab to explore
    window.history.replaceState({}, "", "/explore/some-page");

    render(<AppUrlListener />);
    const listener = mocks.addListener.mock.calls[0]?.[1];
    const query = new URLSearchParams({
      state: "state-123",
      code: "auth-code-xyz",
    });

    listener({
      url: `https://gamenode.app/connections/callback/xbox?${query}`,
    });

    // Deep link preserves the active /explore tab prefix, query params, and closes browser!
    expect(mocks.push).toHaveBeenCalledWith(
      `/explore/connections/callback/xbox?${query}`,
    );
    expect(mocks.closeBrowser).toHaveBeenCalledTimes(1);

    cleanup();
    await waitFor(() => expect(mocks.removeListener).toHaveBeenCalled());
    window.history.replaceState({}, "", "/");
  });
});
