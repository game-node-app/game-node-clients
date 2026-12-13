// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ApiError,
  CollectionsEntriesService,
  Game,
  PreferredPlatformService,
} from "@repo/wrapper/server";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";
import { GameInfoQuickAddMenu } from "../../../../../packages/ui/src/components/game/info/GameInfoQuickAddMenu";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@mantine/notifications", () => ({
  notifications: { show: vi.fn() },
}));

const mocks = vi.hoisted(() => ({
  session: {
    data: { user: { id: "viewer" } } as { user: { id: string } } | null,
    isPending: false,
  },
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => mocks.session,
    getSession: vi.fn(),
  },
}));

const game = { id: 1, name: "Quick add game" } as unknown as Game;

function notFound() {
  return new ApiError(
    {} as never,
    {
      url: "/v1/collections-entries/game/1/own",
      ok: false,
      status: 404,
      statusText: "Not Found",
      body: {},
    } as never,
    "Not found",
  );
}

beforeEach(() => {
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "https://cdn.example.com",
    serverUrl: "https://api.example.com",
    searchUrl: "https://search.example.com",
  });
  mocks.session = { data: { user: { id: "viewer" } }, isPending: false };
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("max-width"),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("invalidates the library caches after the quick add writes an entry", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockRejectedValue(notFound());
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue(undefined as never);
  const preferredPlatformsSpy = vi
    .spyOn(
      PreferredPlatformService,
      "preferredPlatformControllerFindAllByUserIdV1",
    )
    .mockResolvedValue([
      {
        id: 1,
        libraryUserId: "viewer",
        platformId: 6,
        enabled: true,
      } as never,
    ]);

  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
  const librarySummaryKey = ["library", "summary", "viewer", null, null, null];
  const libraryEntriesKey = [
    "library",
    "entries",
    "library",
    "viewer",
    null,
    {},
    "viewer",
  ];
  const ownEntryKey = ["collection-entries", "own", game.id];
  const unrelatedKey = ["daily", "today", "viewer"];
  client.setQueryData(librarySummaryKey, 7);
  client.setQueryData(libraryEntriesKey, { pages: [] });
  client.setQueryData(ownEntryKey, null);
  client.setQueryData(unrelatedKey, 1);

  render(
    <MantineProvider>
      <QueryClientProvider client={client}>
        <GameInfoQuickAddMenu game={game}>
          <button type="button">quick-add</button>
        </GameInfoQuickAddMenu>
      </QueryClientProvider>
    </MantineProvider>,
  );

  // Nothing is read until the menu is opened.
  expect(preferredPlatformsSpy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "quick-add" }));
  const menuItems = await screen.findAllByRole("menuitem");

  // The mutation only writes once the enabled preferred platforms are loaded.
  await waitFor(() =>
    expect(
      client.getQueryState(["preferred", "platforms", "own"])?.status,
    ).toBe("success"),
  );

  fireEvent.click(menuItems[0]);

  await waitFor(() => expect(createSpy).toHaveBeenCalled());
  await waitFor(() =>
    expect(client.getQueryState(librarySummaryKey)?.isInvalidated).toBe(true),
  );
  expect(client.getQueryState(libraryEntriesKey)?.isInvalidated).toBe(true);
  expect(client.getQueryState(ownEntryKey)?.isInvalidated).toBe(true);
  expect(client.getQueryState(unrelatedKey)?.isInvalidated).toBe(false);
});
