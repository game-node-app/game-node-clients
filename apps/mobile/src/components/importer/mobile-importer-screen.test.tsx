// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ConnectionsService,
  ImporterBatchImportResponseDto,
  ImporterPaginatedResponseDto,
  ImporterService,
  LibrariesService,
  OwnUserConnectionDto,
  type ImporterResponseItemDto,
  type ImporterSummaryDto,
  type Library,
} from "@repo/wrapper/server";
import {
  UIProvider,
  type UIHookRegistry,
  type RouterHookProps,
} from "@repo/ui";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { MobileImporterScreen } from "./mobile/MobileImporterScreen";
import enTranslations from "../../../../../packages/locales/src/translations/json/en.json";

const router = vi.hoisted<Partial<RouterHookProps>>(() => ({
  back: vi.fn(),
  push: vi.fn(async () => {}),
  pathname: "/home/importer/steam",
  query: new URLSearchParams(),
}));

const openExternalUrl = vi.hoisted(() => vi.fn(async (_url: string) => {}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    i18n: { language: "en" },
    t: (key: string, options?: Record<string, unknown>) => {
      const pluralSuffix =
        options?.count == null
          ? null
          : Number(options.count) === 1
            ? "_one"
            : "_other";
      const lookup = (lookupKey: string) => {
        let value: unknown = enTranslations;
        for (const part of lookupKey.split(".")) {
          value =
            typeof value === "object" && value !== null
              ? (value as Record<string, unknown>)[part]
              : undefined;
        }
        return typeof value === "string" ? value : undefined;
      };

      const template =
        (pluralSuffix ? lookup(`${key}${pluralSuffix}`) : undefined) ??
        lookup(key);

      if (typeof template !== "string") return key;

      return template.replace(/\{\{(\w+)\}\}/g, (_, name) =>
        String(options?.[name] ?? `{{${name}}}`),
      );
    },
  }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "test-user-id" }),
);

vi.mock("@capacitor/haptics", () => ({
  Haptics: {
    impact: vi.fn(async () => {}),
    notification: vi.fn(async () => {}),
  },
  ImpactStyle: { Light: "LIGHT" },
  NotificationType: { Success: "SUCCESS" },
}));

vi.mock("@ionic/react", async () => {
  const ReactModule = await import("react");

  return {
    IonPage: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
    IonHeader: ({ children }: { children?: React.ReactNode }) => (
      <header>{children}</header>
    ),
    IonContent: ReactModule.forwardRef(function IonContentMock(
      { children }: { children?: React.ReactNode },
      ref,
    ) {
      ReactModule.useImperativeHandle(ref, () => ({
        getScrollElement: async () => null,
      }));
      return <div>{children}</div>;
    }),
    IonFooter: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
    IonRefresher: () => null,
    IonRefresherContent: () => null,
    useIonViewDidEnter: () => {},
    useIonViewWillLeave: () => {},
  };
});

const MockLink = ({
  children,
  ...props
}: import("react").ComponentProps<"a">) => <a {...props}>{children}</a>;

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
}

function createHooks(): UIHookRegistry {
  return {
    useRouter: () => router as RouterHookProps,
    openExternalUrl,
  };
}

function renderScreen(source = "steam") {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MantineProvider>
        <UIProvider presenters={{ Link: MockLink }} hooks={createHooks()}>
          <MobileImporterScreen source={source} />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

const connectionFixture = {
  id: 1,
  type: "steam",
  unprocessedCount: 2,
  lastSyncedAt: "2026-10-25T12:00:00Z",
  sourceUserId: "76561198000000000",
  sourceUsername: "tester",
  authStatus: "connected",
  isImporterViable: true,
  isImporterWatchViable: false,
  isPlaytimeImportViable: true,
  isAchievementImportViable: false,
  profileUserId: "test-user-id",
  isAutoImportEnabled: false,
  autoImportCollection: null,
  autoImportCollectionId: null,
} as unknown as OwnUserConnectionDto;

const libraryFixture = {
  userId: "test-user-id",
  collections: [
    { id: "col-1", name: "Favorites" },
    { id: "col-2", name: "Backlog" },
  ],
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
} as unknown as Library;

function createEntry(
  overrides: Partial<ImporterResponseItemDto> & {
    id: number;
    gameId: number;
    name: string;
  },
): ImporterResponseItemDto {
  const { id, gameId, name, ...rest } = overrides;

  return {
    id,
    uid: `steam-${id}`,
    name,
    gameId,
    isInLibrary: false,
    preferredPlatformId: 1,
    origin: {},
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    psnExtraMappings: null,
    playtimeMinutes: 120,
    lastPlayedAt: "2026-10-01T00:00:00Z",
    game: {
      id: gameId,
      name,
      cover: {
        id: gameId * 10,
        url: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1234.jpg",
      },
    },
    ...rest,
  } as unknown as ImporterResponseItemDto;
}

function createPage(
  data: ImporterResponseItemDto[],
  summary: ImporterSummaryDto,
): ImporterPaginatedResponseDto {
  return {
    data,
    pagination: {
      totalItems: data.length,
      totalPages: 1,
      hasNextPage: false,
    },
    summary,
  };
}

const hades = createEntry({ id: 101, gameId: 1, name: "Hades" });
const celeste = createEntry({
  id: 102,
  gameId: 2,
  name: "Celeste",
  isInLibrary: true,
  playtimeMinutes: null,
  lastPlayedAt: null,
  game: {
    id: 2,
    name: "Celeste",
    cover: null,
  } as ImporterResponseItemDto["game"],
});

const readyPage = createPage([hades, celeste], {
  totalFound: 2,
  inLibraryCount: 1,
  availableCount: 1,
  hasPlaytime: true,
});

function createProviderError(status: number, errorCode?: string) {
  return {
    status,
    body: errorCode ? { errorCode } : null,
    message: errorCode ?? `HTTP ${status}`,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  vi.spyOn(
    ConnectionsService,
    "connectionsControllerFindOwnByTypeV1",
  ).mockResolvedValue(connectionFixture);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue(libraryFixture);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Mobile game importer", () => {
  it("M0: shows the skeleton rows while the queue loads", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockReturnValue(new Promise(() => {}) as never);

    renderScreen();

    expect(screen.getByTestId("mobile-importer-skeleton")).toBeTruthy();
    expect(screen.getAllByTestId("mobile-importer-skeleton-row").length).toBe(
      8,
    );
    expect(screen.queryByTestId("mobile-importer-list")).toBeNull();
  });

  it("M1: renders the queue, source header, select-all and the inline in-library row", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(readyPage);

    renderScreen();

    expect(await screen.findByText("Hades")).toBeTruthy();

    expect(screen.getByText("Import from Steam")).toBeTruthy();
    expect(screen.getByText("tester")).toBeTruthy();
    expect(screen.getByText(/^Steam · synced /)).toBeTruthy();
    expect(screen.getByText("1 to import · 1 already in library")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Import all" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Select all" })).toBeTruthy();

    // Meta combines playtime and relative last-played time.
    expect(screen.getByText(/^2 h · played /)).toBeTruthy();

    // The available game is a full-row touch target.
    expect(screen.getByTestId("importer-row-1").tagName).toBe("BUTTON");

    // The in-library row is non-interactive and has no checkbox.
    const inLibraryRow = screen.getByTestId("importer-row-2");
    expect(inLibraryRow.tagName).toBe("DIV");
    expect(within(inLibraryRow).getByText("In library")).toBeTruthy();
    expect(inLibraryRow.querySelector("button")).toBeNull();
  });

  it("M2: tapping a row enters selection mode and shows the action bar", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(readyPage);

    renderScreen();

    fireEvent.click(await screen.findByTestId("importer-row-1"));

    await waitFor(() => {
      expect(screen.getByText("1 selected")).toBeTruthy();
    });

    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Deselect all" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ignore" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Import 1 game" })).toBeTruthy();
    expect(Haptics.impact).toHaveBeenCalledWith({ style: ImpactStyle.Light });
  });

  it("M3: the options sheet picks a status and collections before importing", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(readyPage);
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockResolvedValue({
        importedCount: 1,
        skippedCount: 0,
      } as ImporterBatchImportResponseDto);

    renderScreen();

    fireEvent.click(await screen.findByTestId("importer-row-1"));
    fireEvent.click(
      await screen.findByRole("button", { name: "Import 1 game" }),
    );

    const sheet = await screen.findByTestId("mobile-importer-options-sheet");

    expect(within(sheet).getAllByText("Import 1 game").length).toBe(2);
    expect(
      within(sheet).getByText("Choose how they enter your library."),
    ).toBeTruthy();

    for (const status of [
      "Planned",
      "Playing",
      "Finished",
      "Ongoing",
      "Dropped",
    ]) {
      expect(within(sheet).getByRole("button", { name: status })).toBeTruthy();
    }

    fireEvent.click(within(sheet).getByRole("button", { name: "Finished" }));
    fireEvent.click(within(sheet).getByTestId("importer-collections-row"));

    await waitFor(() => {
      expect(within(sheet).getByText("Favorites")).toBeTruthy();
    });

    fireEvent.click(within(sheet).getByRole("button", { name: "Favorites" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Done" }));

    expect(within(sheet).getByText("1 selected")).toBeTruthy();

    fireEvent.click(
      within(sheet).getByRole("button", { name: "Import 1 game" }),
    );

    await waitFor(() => {
      expect(importSpy).toHaveBeenCalledWith("steam", {
        externalGameIds: [101],
        status: "finished",
        collectionIds: ["col-1"],
      });
    });

    await waitFor(() => {
      expect(screen.getByText("1 game imported as Finished")).toBeTruthy();
    });
  });

  it("M4/M5: shows progress with Stop and then the result bar, keeping the Imported pill after refetch", async () => {
    vi.spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockResolvedValueOnce(readyPage)
      .mockResolvedValue(
        createPage(
          [
            createEntry({
              id: 101,
              gameId: 1,
              name: "Hades",
              isInLibrary: true,
            }),
            celeste,
          ],
          {
            totalFound: 2,
            inLibraryCount: 2,
            availableCount: 0,
            hasPlaytime: true,
          },
        ),
      );

    let resolveImport!: (value: ImporterBatchImportResponseDto) => void;
    vi.spyOn(
      ImporterService,
      "importerControllerImportBatchV1",
    ).mockReturnValue(
      new Promise<ImporterBatchImportResponseDto>((resolve) => {
        resolveImport = resolve;
      }) as never,
    );

    renderScreen();

    fireEvent.click(await screen.findByTestId("importer-row-1"));
    fireEvent.click(
      await screen.findByRole("button", { name: "Import 1 game" }),
    );
    fireEvent.click(
      within(
        await screen.findByTestId("mobile-importer-options-sheet"),
      ).getByRole("button", { name: "Import 1 game" }),
    );

    await waitFor(() => {
      expect(screen.getByText("Importing 1 game")).toBeTruthy();
    });
    expect(screen.getByText("0 of 1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy();

    resolveImport({
      importedCount: 1,
      skippedCount: 0,
    } as ImporterBatchImportResponseDto);

    await waitFor(() => {
      expect(screen.getByText("1 game imported as Planned")).toBeTruthy();
    });
    expect(screen.getByText("Your library has been updated.")).toBeTruthy();
    expect(
      within(screen.getByTestId("importer-row-1")).getByText("Imported"),
    ).toBeTruthy();
    expect(
      within(screen.getByTestId("importer-row-2")).getByText("In library"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "View library" })).toBeTruthy();
    expect(Haptics.notification).toHaveBeenCalled();
  });

  it("M5: a failed game offers retry and completes on the second batch", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(readyPage);
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockRejectedValueOnce(new Error("Batch failed"))
      .mockResolvedValueOnce({
        importedCount: 1,
        skippedCount: 0,
      } as ImporterBatchImportResponseDto);

    renderScreen();

    fireEvent.click(await screen.findByTestId("importer-row-1"));
    fireEvent.click(
      await screen.findByRole("button", { name: "Import 1 game" }),
    );
    fireEvent.click(
      within(
        await screen.findByTestId("mobile-importer-options-sheet"),
      ).getByRole("button", { name: "Import 1 game" }),
    );

    await waitFor(() => {
      expect(screen.getByText("Hades failed. Try again or skip.")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(importSpy).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(screen.getByText("1 game imported as Planned")).toBeTruthy();
    });
    expect(screen.getByRole("button", { name: "Continue" })).toBeTruthy();
  });

  it("M6: every game already imported shows the final state", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      createPage([], {
        totalFound: 3,
        inLibraryCount: 3,
        availableCount: 0,
        hasPlaytime: true,
      }),
    );

    renderScreen();

    expect(await screen.findByText("All imported")).toBeTruthy();
    expect(
      screen.getByText(
        "All 3 public games from tester are already in GameNode. New Steam games appear here on the next sync.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "View library" })).toBeTruthy();
    expect(
      screen.getByText("Missing a game? Check that it's public on Steam."),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Import all" })).toBeNull();
  });

  it("M7: private library explains the steps and lets the user retry", async () => {
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValue({
        status: 400,
        body: { errorCode: "LIBRARY_PRIVATE" },
        message: "Your library is private",
      });

    renderScreen();

    expect(
      await screen.findByText("We couldn't read your library"),
    ).toBeTruthy();
    expect(screen.getByText("Steam · private library")).toBeTruthy();
    expect(
      screen.getByText(
        "Your profile or games are private on Steam. Make both public and try again.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Open your Steam profile privacy")).toBeTruthy();
    expect(
      screen.getByText('Set "My profile" and "Game details" to Public'),
    ).toBeTruthy();
    expect(screen.getByText("Come back here and tap Try again")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Open Steam privacy" }));
    expect(openExternalUrl).toHaveBeenCalledWith(
      "https://steamcommunity.com/profiles/76561198000000000/edit/settings",
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(entriesSpy).toHaveBeenCalledTimes(2);
    });
  });

  it("M7: disables the private-library retry while a connection sync retry is pending", async () => {
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnByTypeV1",
    ).mockResolvedValue({
      ...connectionFixture,
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
    } as unknown as OwnUserConnectionDto);
    let resolveSync!: () => void;
    const syncSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerRetrySyncV1")
      .mockReturnValue(
        new Promise<void>((resolve) => {
          resolveSync = resolve;
        }) as never,
      );
    vi.spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValueOnce({
        status: 400,
        body: { errorCode: "LIBRARY_PRIVATE" },
        message: "Your library is private",
      })
      .mockResolvedValueOnce(readyPage);

    renderScreen();

    expect(
      await screen.findByText("We couldn't read your library"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(syncSpy).toHaveBeenCalledWith("steam"));
    const pendingRetry = screen.getByRole("button", {
      name: "Try again",
    }) as HTMLButtonElement;
    expect(pendingRetry.disabled).toBe(true);

    fireEvent.click(pendingRetry);
    expect(syncSpy).toHaveBeenCalledTimes(1);

    resolveSync();
    expect(await screen.findByText("Hades")).toBeTruthy();
    expect(screen.queryByText("We couldn't read your library")).toBeNull();
  });

  it("M-error: keeps search available so a search-scoped failure can be cleared", async () => {
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockResolvedValue(readyPage);

    renderScreen();

    expect(await screen.findByText("Hades")).toBeTruthy();
    entriesSpy.mockRejectedValue(
      createProviderError(429, "PROVIDER_THROTTLED"),
    );

    const search = screen.getByPlaceholderText("Search Steam");
    fireEvent.change(search, { target: { value: "zelda" } });

    expect(
      await screen.findByText(
        "Steam is limiting requests right now. Wait a moment, then try again.",
        {},
        { timeout: 3000 },
      ),
    ).toBeTruthy();
    const searchInError = screen.getByPlaceholderText("Search Steam");
    expect((searchInError as HTMLInputElement).value).toBe("zelda");

    entriesSpy.mockResolvedValue(readyPage);
    fireEvent.change(searchInError, { target: { value: "" } });

    expect(await screen.findByText("Hades")).toBeTruthy();
    expect(
      screen.queryByText(
        "Steam is limiting requests right now. Wait a moment, then try again.",
      ),
    ).toBeNull();
  });

  it.each([
    [
      "generic",
      createProviderError(502, "PROVIDER_SYNC_FAILED"),
      "We couldn't load your Steam import queue. Try again.",
    ],
    [
      "throttled",
      createProviderError(429, "PROVIDER_THROTTLED"),
      "Steam is limiting requests right now. Wait a moment, then try again.",
    ],
    [
      "unavailable",
      createProviderError(503, "PROVIDER_UNAVAILABLE"),
      "Steam is unavailable right now. Try again in a few minutes.",
    ],
  ])(
    "M-error: %s error shows recovery copy and Try again clears it on success",
    async (_kind, error, copy) => {
      const entriesSpy = vi
        .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
        .mockRejectedValue(error);

      renderScreen();

      expect(await screen.findByText(copy)).toBeTruthy();
      expect(screen.getByText("Failed to load import queue.")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Reconnect" })).toBeNull();

      const callsBeforeRetry = entriesSpy.mock.calls.length;
      entriesSpy.mockResolvedValue(readyPage);

      fireEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(await screen.findByText("Hades")).toBeTruthy();
      await waitFor(() => {
        expect(entriesSpy.mock.calls.length).toBe(callsBeforeRetry + 1);
      });
      expect(screen.queryByText(copy)).toBeNull();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    },
  );

  it("M-error: reauth offers reconnect/retry, then a successful queue load clears the error", async () => {
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnByTypeV1",
    ).mockResolvedValue({
      ...connectionFixture,
      authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
    } as unknown as OwnUserConnectionDto);
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindAvailableConnectionsV1",
    ).mockResolvedValue([
      {
        name: "Steam",
        type: "steam",
        authMode: "redirect",
        isImporterViable: true,
        isImporterWatchViable: false,
        isPlaytimeImportViable: true,
        isAchievementImportViable: false,
        iconName: "steam",
      },
    ] as never);
    const initAuthSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerInitRedirectAuthV1")
      .mockResolvedValue({
        authorizationUrl: "https://steam.example/authorize",
        state: "state-1",
      });
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValue(createProviderError(409, "REAUTH_REQUIRED"));

    renderScreen();

    expect(
      await screen.findByText(
        "Your Steam session expired. Reconnect your account to continue importing.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reconnect" }));

    expect(await screen.findByText("Set up connection")).toBeTruthy();
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Reconnect" }),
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

    entriesSpy.mockResolvedValue(readyPage);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Hades")).toBeTruthy();
    expect(
      screen.queryByText(
        "Your Steam session expired. Reconnect your account to continue importing.",
      ),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Reconnect" })).toBeNull();
  });

  it("M-error: retries a failed connection sync before refetching the queue", async () => {
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnByTypeV1",
    ).mockResolvedValue({
      ...connectionFixture,
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
    } as unknown as OwnUserConnectionDto);
    const retrySyncSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerRetrySyncV1")
      .mockResolvedValue(undefined as never);
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValueOnce(createProviderError(503, "PROVIDER_UNAVAILABLE"))
      .mockResolvedValueOnce(readyPage);

    renderScreen();

    expect(
      await screen.findByText(
        "Steam is unavailable right now. Try again in a few minutes.",
      ),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(retrySyncSpy).toHaveBeenCalledWith("steam");
      expect(entriesSpy).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText("Hades")).toBeTruthy();
    expect(
      screen.queryByText(
        "Steam is unavailable right now. Try again in a few minutes.",
      ),
    ).toBeNull();
  });
});
