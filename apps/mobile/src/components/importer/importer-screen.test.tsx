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
import dayjs from "dayjs";
import {
  ApiError,
  ConnectionsService,
  ImporterBatchStatusRequestDto,
  ImporterPaginatedResponseDto,
  ImporterService,
  LibrariesService,
  OwnUserConnectionDto,
} from "@repo/wrapper/server";
import type {
  Game,
  ImporterResponseItemDto,
  ImporterSummaryDto,
  Library,
} from "@repo/wrapper/server";
import { UIProvider } from "@repo/ui";
import { ImporterScreen } from "../../../../../packages/ui/src/components/importer/view/ImporterScreen";
import enTranslations from "../../../../../packages/locales/src/translations/json/en.json";

const mocks = vi.hoisted(() => ({
  showNotification: vi.fn(),
  updateNotification: vi.fn(),
}));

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

function lookupTranslation(key: string): unknown {
  let value: unknown = enTranslations;
  for (const part of key.split(".")) {
    value =
      typeof value === "object" && value !== null
        ? (value as Record<string, unknown>)[part]
        : undefined;
  }
  return value;
}

function translate(key: string, options?: Record<string, unknown>) {
  let value = lookupTranslation(key);

  if (typeof value !== "string" && options?.count !== undefined) {
    const pluralSuffix = Number(options.count) === 1 ? "one" : "other";
    value = lookupTranslation(`${key}_${pluralSuffix}`);
  }

  if (typeof value !== "string") return key;

  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(options?.[name] ?? `{{${name}}}`),
  );
}

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: translate,
    i18n: { language: "en" },
  }),
}));

const MockLink = ({ children, ...props }: React.ComponentProps<"a">) => (
  <a {...props}>{children}</a>
);

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];

  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];
  private readonly callback: (
    entries: Array<{ isIntersecting: boolean; target: Element }>,
  ) => void;

  constructor(
    callback: (
      entries: Array<{ isIntersecting: boolean; target: Element }>,
    ) => void,
  ) {
    this.callback = callback;
    MockIntersectionObserver.instances.push(this);
  }

  observe(target: Element) {
    this.callback([{ isIntersecting: true, target }]);
  }

  unobserve() {}

  disconnect() {}

  takeRecords() {
    return [];
  }
}

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
}

const openExternalUrl = vi.fn();

function renderUI(
  ui: React.ReactElement,
  client = createTestQueryClient(),
  hooks: Partial<import("@repo/ui").UIHookRegistry> = { openExternalUrl },
) {
  return render(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <UIProvider
          presenters={{ Link: MockLink }}
          hooks={hooks as unknown as import("@repo/ui").UIHookRegistry}
        >
          {ui}
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

function makeConnection(
  source = "steam",
  sourceUsername = "tester",
): OwnUserConnectionDto {
  return {
    id: 1,
    type: source as unknown as OwnUserConnectionDto.type,
    unprocessedCount: 0,
    lastSyncedAt: "2026-10-25T12:00:00Z",
    sourceUserId: "76561198000000000",
    sourceUsername,
    authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
    isImporterViable: true,
    isImporterWatchViable: false,
    isPlaytimeImportViable: true,
    isAchievementImportViable: true,
    profileUserId: "test-user-id",
    isAutoImportEnabled: false,
    autoImportCollection: null,
    autoImportCollectionId: null,
  };
}

function makeEntry(
  id: number,
  overrides: Partial<ImporterResponseItemDto> = {},
): ImporterResponseItemDto {
  const gameId = overrides.gameId ?? id;
  const name = overrides.name ?? `Game ${id}`;

  return {
    id,
    uid: `steam-${id}`,
    gameId,
    name,
    game: { id: gameId, name, cover: null } as unknown as Game,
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
    hasPlaytime: false,
    ...overrides,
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

function createProviderError(status: number, errorCode?: string) {
  return {
    status,
    body: errorCode ? { errorCode } : null,
    message: errorCode ?? `HTTP ${status}`,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  MockIntersectionObserver.instances = [];
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "test-user-id",
    collections: [
      {
        id: "col-1",
        name: "Favorites",
      },
      {
        id: "col-2",
        name: "Backlog",
      },
    ],
  } as unknown as Library);
  vi.spyOn(
    ConnectionsService,
    "connectionsControllerFindOwnByTypeV1",
  ).mockResolvedValue(makeConnection());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ImporterScreen Web redesign", () => {
  it("W1 · renders the queue, summary, playtime, relative last played, in-library row and import-all CTA", async () => {
    const hadesCover = {
      id: 10,
      url: "https://images.igdb.com/igdb/image/upload/t_cover_small/hades.jpg",
    };
    const lastPlayed = dayjs().subtract(2, "day").toISOString();

    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage(
        [
          makeEntry(101, {
            gameId: 1,
            name: "Hades",
            playtimeMinutes: 1500,
            lastPlayedAt: lastPlayed,
            game: {
              id: 1,
              name: "Hades",
              cover: hadesCover,
            } as unknown as Game,
          }),
          makeEntry(102, {
            gameId: 2,
            name: "Celeste",
            isInLibrary: true,
            game: { id: 2, name: "Celeste", cover: null } as unknown as Game,
          }),
          makeEntry(103, {
            gameId: 3,
            name: "Dead Cells",
            playtimeMinutes: 30,
            game: {
              id: 3,
              name: "Dead Cells",
              cover: {
                id: 30,
                url: "https://images.igdb.com/igdb/image/upload/t_cover_small/dead.jpg",
              },
            } as unknown as Game,
          }),
        ],
        {
          summary: makeSummary(2, {
            totalFound: 3,
            inLibraryCount: 1,
            hasPlaytime: true,
          }),
        },
      ),
    );

    renderUI(<ImporterScreen source={"steam"} />);

    await screen.findByText("Hades");

    expect(screen.getByText("Game importer")).toBeTruthy();
    expect(
      screen.getByText("Bring games from your Steam library into GameNode."),
    ).toBeTruthy();
    expect(screen.getByText("Steam")).toBeTruthy();
    expect(screen.getByText("tester's library")).toBeTruthy();
    expect(
      screen.getByText("3 games found · 1 already in library · 2 available"),
    ).toBeTruthy();

    expect(screen.getByText("Game")).toBeTruthy();
    expect(screen.getByText("Playtime")).toBeTruthy();
    expect(screen.getByText("Status")).toBeTruthy();

    expect(screen.getByText("25 h")).toBeTruthy();
    expect(screen.getByText("< 1 h")).toBeTruthy();
    expect(screen.getByText("Played 2 days ago")).toBeTruthy();

    expect(screen.getByText("Already in library")).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: "Celeste" })).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Hades" })).toBeTruthy();

    expect(screen.getByRole("button", { name: "Import all (2)" })).toBeTruthy();
    expect(screen.getByLabelText("Search your Steam library")).toBeTruthy();
    expect(screen.getByLabelText("Sort games")).toBeTruthy();
    expect(screen.getByText("Initial status")).toBeTruthy();

    const collectionsTrigger = screen.getByRole("button", {
      name: "Collections",
    });
    expect(collectionsTrigger.textContent).toContain("None");

    fireEvent.click(collectionsTrigger);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Favorites" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Collections" }).textContent,
      ).toContain("1 selected");
    });
  });

  it("W1 · loads the next page when the sentinel becomes visible", async () => {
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
          return makePage([makeEntry(1, { name: "Hades" })], {
            hasNextPage: true,
            totalItems: 2,
            summary: makeSummary(2, { totalFound: 2 }),
          });
        }

        return makePage([makeEntry(2, { name: "Dead Cells" })], {
          totalItems: 2,
          summary: makeSummary(2, { totalFound: 2 }),
        });
      }) as unknown as typeof ImporterService.importerControllerFindUnprocessedEntriesV1);

    renderUI(<ImporterScreen source={"steam"} />);

    await screen.findByText("Hades");
    await screen.findByText("Dead Cells");

    expect(findSpy).toHaveBeenNthCalledWith(
      2,
      "steam",
      false,
      undefined,
      50,
      50,
      undefined,
    );
  });

  it("W2 · selects rows, shows the indeterminate/checked select-all state and imports/ignores the selection", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage(
        [
          makeEntry(101, { gameId: 1, name: "Hades" }),
          makeEntry(102, { gameId: 2, name: "Celeste" }),
        ],
        { summary: makeSummary(2, { totalFound: 2 }) },
      ),
    );
    const changeStatusSpy = vi
      .spyOn(ImporterService, "importerControllerChangeStatusBatchV1")
      .mockResolvedValue(undefined);

    renderUI(<ImporterScreen source={"steam"} />);

    const selectAll = await screen.findByRole("checkbox", {
      name: "Select all",
    });
    const hades = screen.getByRole("checkbox", { name: "Hades" });

    expect(selectAll.getAttribute("aria-checked")).toBe("false");
    expect(hades.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("0 of 2 selected")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Import all (2)" })).toBeTruthy();

    fireEvent.click(hades);

    expect(screen.getByText("1 of 2 selected")).toBeTruthy();
    expect(selectAll.getAttribute("aria-checked")).toBe("mixed");
    expect(screen.getByRole("button", { name: "Ignore" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Import 1 game" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Select all" }));

    await waitFor(() => {
      expect(selectAll.getAttribute("aria-checked")).toBe("true");
    });
    expect(screen.getByText("2 of 2 selected")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Import 2 games" })).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox", { name: "Celeste" }));
    expect(selectAll.getAttribute("aria-checked")).toBe("mixed");
    expect(screen.getByText("1 of 2 selected")).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox", { name: "Celeste" }));
    await waitFor(() => {
      expect(selectAll.getAttribute("aria-checked")).toBe("true");
    });

    fireEvent.click(screen.getByRole("button", { name: "Ignore" }));

    await waitFor(() => {
      expect(changeStatusSpy).toHaveBeenCalledWith({
        source: "steam",
        externalGameIds: [101, 102],
        status: ImporterBatchStatusRequestDto.status.IGNORED,
      });
    });

    await waitFor(() => {
      expect(screen.queryByText("Hades")).toBeNull();
      expect(screen.queryByText("Celeste")).toBeNull();
    });
  });

  it("W3 · renders the all-imported state with a library link", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage([], {
        summary: makeSummary(0, {
          totalFound: 2,
          inLibraryCount: 2,
        }),
      }),
    );

    renderUI(<ImporterScreen source={"steam"} />);

    await screen.findByText("All caught up");

    expect(
      screen.getByText("Your Steam library is already synced with GameNode."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "All public games from tester's Steam library are already in GameNode.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Missing a game? Check that your profile and games are set to public on Steam.",
      ),
    ).toBeTruthy();

    const libraryLink = screen.getByRole("link", { name: "View library" });
    expect(libraryLink.getAttribute("href")).toBe("/library/test-user-id");
    expect(screen.queryByRole("button", { name: /Import all/ })).toBeNull();
  });

  it("W4 · renders the private-library steps, retries and opens the privacy page", async () => {
    const findSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValueOnce(createLibraryPrivateError())
      .mockResolvedValueOnce(
        makePage([], {
          summary: makeSummary(0, { totalFound: 0, inLibraryCount: 0 }),
        }),
      );

    renderUI(<ImporterScreen source={"steam"} />);

    await screen.findByText("Could not read your library");

    expect(
      screen.getByText(
        "tester's Steam library is private. To import, set your profile and games to public.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Open your Steam privacy settings")).toBeTruthy();
    expect(
      screen.getByText('Set "My profile" and "Game details" to Public'),
    ).toBeTruthy();
    expect(screen.getByText("Come back here and try again")).toBeTruthy();
    expect(screen.getByText("Could not access tester's library")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Open Steam privacy" }));
    expect(openExternalUrl).toHaveBeenCalledWith(
      "https://steamcommunity.com/profiles/76561198000000000/edit/settings",
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(findSpy).toHaveBeenCalledTimes(2));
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
    "W-error · %s error shows recovery copy and Try again clears it on success",
    async (_kind, error, copy) => {
      const entriesSpy = vi
        .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
        .mockRejectedValue(error);

      renderUI(<ImporterScreen source={"steam"} />);

      expect(await screen.findByText(copy)).toBeTruthy();
      expect(screen.getByText("Failed to load import queue.")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Reconnect" })).toBeNull();

      const callsBeforeRetry = entriesSpy.mock.calls.length;
      entriesSpy.mockResolvedValue(
        makePage([makeEntry(101, { gameId: 1, name: "Hades" })], {
          summary: makeSummary(1, { totalFound: 1 }),
        }),
      );

      fireEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(await screen.findByText("Hades")).toBeTruthy();
      await waitFor(() => {
        expect(entriesSpy.mock.calls.length).toBe(callsBeforeRetry + 1);
      });
      expect(screen.queryByText(copy)).toBeNull();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    },
  );

  it("W-error · retries a failed connection sync before refetching the queue", async () => {
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnByTypeV1",
    ).mockResolvedValue({
      ...makeConnection(),
      authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
      lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
    });
    const retrySyncSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerRetrySyncV1")
      .mockResolvedValue(undefined as never);
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValueOnce(createProviderError(503, "PROVIDER_UNAVAILABLE"))
      .mockResolvedValueOnce(
        makePage([makeEntry(101, { gameId: 1, name: "Hades" })], {
          summary: makeSummary(1, { totalFound: 1 }),
        }),
      );

    renderUI(<ImporterScreen source={"steam"} />);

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

  it("W-error · reauth offers reconnect/retry, then a successful queue load clears the error", async () => {
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnByTypeV1",
    ).mockResolvedValue({
      ...makeConnection(),
      authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
    });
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
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockRejectedValue(createProviderError(409, "REAUTH_REQUIRED"));

    renderUI(<ImporterScreen source={"steam"} />);

    expect(
      await screen.findByText(
        "Your Steam session expired. Reconnect your account to continue importing.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reconnect" }));

    expect(await screen.findByText("Set up connection")).toBeTruthy();
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByRole("button", { name: "Reconnect" }),
    ).toBeTruthy();
    const closeButton = dialog.querySelector<HTMLButtonElement>(
      ".mantine-Modal-close",
    );
    expect(closeButton).not.toBeNull();
    fireEvent.click(closeButton!);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    entriesSpy.mockResolvedValue(
      makePage([makeEntry(101, { gameId: 1, name: "Hades" })], {
        summary: makeSummary(1, { totalFound: 1 }),
      }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Hades")).toBeTruthy();
    expect(
      screen.queryByText(
        "Your Steam session expired. Reconnect your account to continue importing.",
      ),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Reconnect" })).toBeNull();
  });

  it("W-error · delegated reconnect opens the provider in a new tab and keeps the paste step", async () => {
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnByTypeV1",
    ).mockResolvedValue({
      ...makeConnection("epicgames"),
      authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
    });
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindAvailableConnectionsV1",
    ).mockResolvedValue([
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
    ] as never);
    const initAuthSpy = vi
      .spyOn(ConnectionsService, "connectionsControllerInitRedirectAuthV1")
      .mockResolvedValue({
        authorizationUrl: "https://epic.example/authorize",
        state: "state-1",
      });
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockRejectedValue(createProviderError(409, "REAUTH_REQUIRED"));
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    renderUI(<ImporterScreen source={"epicgames"} />, undefined, {});

    expect(
      await screen.findByText(
        "Your Epic Games session expired. Reconnect your account to continue importing.",
      ),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reconnect" }));
    expect(await screen.findByText("Set up connection")).toBeTruthy();
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Reconnect" }),
    );

    await waitFor(() => {
      expect(initAuthSpy).toHaveBeenCalledWith(
        "epicgames",
        expect.objectContaining({ isAutoImportEnabled: false }),
      );
    });

    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "Open Epic Games sign-in",
      }),
    );

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        "https://epic.example/authorize",
        "_blank",
        "noopener,noreferrer",
      );
    });
    expect(openExternalUrl).not.toHaveBeenCalled();
    expect(await screen.findByLabelText("Authorization code")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("W-error · keeps the search field available and reloads after clearing a failed search", async () => {
    const readyPage = makePage([makeEntry(101, { gameId: 1, name: "Hades" })], {
      summary: makeSummary(1, { totalFound: 1 }),
    });
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockResolvedValue(readyPage);

    renderUI(<ImporterScreen source={"steam"} />);

    expect(await screen.findByText("Hades")).toBeTruthy();
    entriesSpy.mockRejectedValue(
      createProviderError(429, "PROVIDER_THROTTLED"),
    );

    const search = screen.getByLabelText("Search your Steam library");
    fireEvent.change(search, { target: { value: "zelda" } });

    expect(
      await screen.findByText(
        "Steam is limiting requests right now. Wait a moment, then try again.",
        {},
        { timeout: 3000 },
      ),
    ).toBeTruthy();
    const searchInError = screen.getByLabelText(
      "Search your Steam library",
    ) as HTMLInputElement;
    expect(searchInError.value).toBe("zelda");

    entriesSpy.mockResolvedValue(readyPage);
    fireEvent.change(searchInError, { target: { value: "" } });

    expect(await screen.findByText("Hades")).toBeTruthy();
    expect(
      screen.queryByText(
        "Steam is limiting requests right now. Wait a moment, then try again.",
      ),
    ).toBeNull();
  });

  it("W-error · a failed next page keeps rows, shows an inline retry and does not auto-refetch", async () => {
    const pageOne = makePage([makeEntry(101, { gameId: 1, name: "Hades" })], {
      hasNextPage: true,
      totalItems: 2,
      summary: makeSummary(2, { totalFound: 2 }),
    });
    const pageTwo = makePage([makeEntry(102, { gameId: 2, name: "Celeste" })], {
      hasNextPage: false,
      totalItems: 2,
      summary: makeSummary(2, { totalFound: 2 }),
    });
    let failNextPage = true;
    const entriesSpy = vi
      .spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockImplementation((async (
        _source: string,
        _excludeInLibrary: boolean,
        _orderBy: string | undefined,
        _limit: number,
        offset?: number,
      ) => {
        if ((offset ?? 0) > 0) {
          if (failNextPage) {
            return Promise.reject(
              Object.assign(new Error("PROVIDER_THROTTLED"), {
                status: 429,
                body: { errorCode: "PROVIDER_THROTTLED" },
              }),
            );
          }
          return pageTwo;
        }
        return pageOne;
      }) as unknown as typeof ImporterService.importerControllerFindUnprocessedEntriesV1);

    renderUI(<ImporterScreen source={"steam"} />);

    expect(await screen.findByText("Hades")).toBeTruthy();
    expect(
      await screen.findByText(
        "Steam is limiting requests right now. Wait a moment, then try again.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Failed to load import queue.")).toBeNull();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("Hades")).toBeTruthy();
    await waitFor(() => expect(entriesSpy).toHaveBeenCalledTimes(2));

    failNextPage = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Celeste")).toBeTruthy();
    expect(screen.getByText("Hades")).toBeTruthy();
    expect(
      screen.queryByText(
        "Steam is limiting requests right now. Wait a moment, then try again.",
      ),
    ).toBeNull();
  });

  it("W5/W6 · shows batched progress, stops after the current batch and reports the partial result", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      makeEntry(index + 1, { gameId: index + 1 }),
    );
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage(entries, {
        summary: makeSummary(12, { totalFound: 12 }),
      }),
    );

    let resolveFirstBatch!: (value: {
      importedCount: number;
      skippedCount: number;
    }) => void;
    const firstBatch = new Promise<{
      importedCount: number;
      skippedCount: number;
    }>((resolve) => {
      resolveFirstBatch = resolve;
    });
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockImplementationOnce(() => firstBatch as never);

    renderUI(<ImporterScreen source={"steam"} />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Import all (12)" }),
    );

    await screen.findByText("Importing 12 games");
    expect(screen.getByText("0 of 12 completed")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "0",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Stop after current batch" }),
    );
    expect(
      screen.getByRole("button", { name: "Stopping after current batch…" }),
    ).toBeTruthy();

    resolveFirstBatch({ importedCount: 10, skippedCount: 0 });

    await screen.findByText("10 games imported");
    expect(screen.getByText("Import stopped. 2 remaining.")).toBeTruthy();
    expect(importSpy).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("button", { name: "Continue importing" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "View library" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Continue importing" }));

    await screen.findByRole("button", { name: "Import all (12)" });
  });

  it("W6 · renders the success footer and keeps the imported-now pill even after refetch marks rows inLibrary", async () => {
    vi.spyOn(ImporterService, "importerControllerFindUnprocessedEntriesV1")
      .mockResolvedValueOnce(
        makePage(
          [
            makeEntry(101, { gameId: 1, name: "Hades" }),
            makeEntry(102, { gameId: 2, name: "Celeste" }),
          ],
          { summary: makeSummary(2, { totalFound: 2 }) },
        ),
      )
      .mockResolvedValue(
        makePage(
          [
            makeEntry(101, { gameId: 1, name: "Hades", isInLibrary: true }),
            makeEntry(102, { gameId: 2, name: "Celeste", isInLibrary: true }),
          ],
          { summary: makeSummary(0, { totalFound: 2, inLibraryCount: 2 }) },
        ),
      );
    vi.spyOn(
      ImporterService,
      "importerControllerImportBatchV1",
    ).mockResolvedValue({ importedCount: 2, skippedCount: 0 });

    renderUI(<ImporterScreen source={"steam"} />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Import all (2)" }),
    );

    await screen.findByText("2 games imported");
    expect(screen.getByText("Added to your library as Planned.")).toBeTruthy();
    expect(screen.getAllByText("Imported now")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Continue importing" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "View library" })).toBeTruthy();
  });

  it("W6 · keeps failed rows selectable and retries the failed import", async () => {
    vi.spyOn(
      ImporterService,
      "importerControllerFindUnprocessedEntriesV1",
    ).mockResolvedValue(
      makePage(
        [
          makeEntry(101, { gameId: 1, name: "Hades" }),
          makeEntry(102, { gameId: 2, name: "Celeste" }),
        ],
        { summary: makeSummary(2, { totalFound: 2 }) },
      ),
    );
    const importSpy = vi
      .spyOn(ImporterService, "importerControllerImportBatchV1")
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ importedCount: 1, skippedCount: 0 });

    renderUI(<ImporterScreen source={"steam"} />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Import all (2)" }),
    );

    await screen.findByText("0 games imported");
    expect(screen.getByText("2 games failed. Try again or skip.")).toBeTruthy();
    expect(screen.getAllByText("Failed")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();

    const failedRowCheckbox = screen.getByRole("checkbox", { name: "Hades" });
    fireEvent.click(failedRowCheckbox);

    expect(screen.getByText("1 of 2 selected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Import 1 game" }));

    await screen.findByText("1 game imported");
    expect(screen.getByText("Imported now")).toBeTruthy();
    expect(importSpy).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["gog", "GOG"],
    ["epicgames", "Epic Games"],
    ["amazongames", "Amazon Games"],
  ])(
    "hides the playtime column and sort control for %s",
    async (source, sourceName) => {
      vi.spyOn(
        ImporterService,
        "importerControllerFindUnprocessedEntriesV1",
      ).mockResolvedValue(
        makePage(
          [
            makeEntry(101, {
              gameId: 1,
              name: "Hades",
              playtimeMinutes: 120,
            }),
          ],
          {
            summary: makeSummary(1, {
              totalFound: 1,
              hasPlaytime: false,
            }),
          },
        ),
      );

      renderUI(<ImporterScreen source={source} />);

      await screen.findByText("Hades");

      expect(screen.getByText(sourceName)).toBeTruthy();
      expect(screen.queryByText("Playtime")).toBeNull();
      expect(
        document.querySelector('[data-slot="importer-web-playtime"]'),
      ).toBeNull();
      expect(screen.queryByLabelText("Sort games")).toBeNull();
      expect(screen.queryByText("2 h")).toBeNull();
    },
  );
});
