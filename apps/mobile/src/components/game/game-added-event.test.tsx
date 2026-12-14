// @vitest-environment jsdom
import type { PropsWithChildren } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ApiError,
  CollectionEntry,
  CollectionsEntriesService,
  Game,
  GameRepositoryService,
  OnboardingService,
  PreferredPlatformService,
  ReviewsService,
} from "@repo/wrapper/server";
import { setAnalyticsSink } from "../../../../../packages/ui/src/util/analytics";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { UIHookRegistry } from "../../../../../packages/ui/src/context/registry";
import { GameInfoQuickAddMenu } from "../../../../../packages/ui/src/components/game/info/GameInfoQuickAddMenu";
import { CollectionEntryEditForm } from "../../../../../packages/ui/src/components/collection/collection-entry/form/CollectionEntryEditForm";
import { useSaveOnboardingGames } from "../../../../../packages/ui/src/components/onboarding/hooks/useSaveOnboardingGames";
import type { OnboardingPick } from "../../../../../packages/ui/src/components/onboarding/types";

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

vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useGameCoverRequest",
  () => ({
    useGameCoverRequest: () => ({ fields: {}, keyPart: undefined }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/form/CollectionEntryFormDetailsPanel",
  async () => {
    const React = await import("react");
    const { useFormContext } = await import("react-hook-form");
    return {
      CollectionEntryFormDetailsPanel: () => {
        const { setValue } = useFormContext();
        React.useEffect(() => {
          setValue("platformsIds", [6]);
        }, [setValue]);
        return null;
      },
    };
  },
);

vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/form/CollectionEntryFormReviewPanel",
  () => ({ CollectionEntryFormReviewPanel: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/form/CollectionEntryFormDlcsPanel",
  () => ({ CollectionEntryFormDlcsPanel: () => null }),
);

const quickAddGame = { id: 1, name: "Quick add game" } as unknown as Game;

function apiError(status: number) {
  return new ApiError(
    {} as never,
    {
      url: "/v1/test",
      ok: false,
      status,
      statusText: "Error",
      body: {},
    } as never,
    "Error",
  );
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
}

function collectEvents() {
  const events: Array<{ name: string; properties: unknown }> = [];
  setAnalyticsSink((name, properties) => {
    events.push({ name, properties });
  });
  return events;
}

beforeEach(() => {
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "https://cdn.example.com",
    serverUrl: "https://api.example.com",
    searchUrl: "https://search.example.com",
  });
  mocks.session = { data: { user: { id: "viewer" } }, isPending: false };
  vi.mocked(notifications.show).mockClear();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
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
  setAnalyticsSink(null);
  vi.restoreAllMocks();
});

function mockPreferredPlatforms() {
  return vi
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
}

function renderQuickAdd() {
  const client = createQueryClient();
  render(
    <MantineProvider>
      <QueryClientProvider client={client}>
        <GameInfoQuickAddMenu game={quickAddGame}>
          <button type="button">quick-add</button>
        </GameInfoQuickAddMenu>
      </QueryClientProvider>
    </MantineProvider>,
  );
  return client;
}

async function chooseFirstQuickAdd(client: QueryClient) {
  fireEvent.click(screen.getByRole("button", { name: "quick-add" }));
  const menuItems = await screen.findAllByRole("menuitem");
  await waitFor(() =>
    expect(
      client.getQueryState(["preferred", "platforms", "own"])?.status,
    ).toBe("success"),
  );
  fireEvent.click(menuItems[0]);
}

it("emits game_added once when quick-add creates an entry", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockRejectedValue(apiError(404));
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue(undefined as never);
  mockPreferredPlatforms();
  const events = collectEvents();
  const client = renderQuickAdd();

  await chooseFirstQuickAdd(client);

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(events).toHaveLength(1));
  expect(events).toEqual([
    {
      name: "game_added",
      properties: {
        game_id: quickAddGame.id,
        status: CollectionEntry.status.PLAYING,
        surface: "quick_add",
      },
    },
  ]);
});

it("emits nothing when quick-add updates an existing entry", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockResolvedValue({
    id: "entry-1",
    gameId: quickAddGame.id,
    status: CollectionEntry.status.PLANNED,
    collections: [],
    ownedPlatforms: [],
  } as unknown as CollectionEntry);
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue(undefined as never);
  mockPreferredPlatforms();
  const events = collectEvents();
  const client = renderQuickAdd();

  await chooseFirstQuickAdd(client);

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(notifications.show).toHaveBeenCalled());
  expect(events).toEqual([]);
});

it("emits nothing when the quick-add create fails", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockRejectedValue(apiError(404));
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerCreateOrUpdateV1",
  ).mockRejectedValue(new Error("write failed"));
  mockPreferredPlatforms();
  const events = collectEvents();
  const client = renderQuickAdd();

  await chooseFirstQuickAdd(client);

  await waitFor(() => expect(notifications.show).toHaveBeenCalled());
  expect(events).toEqual([]);
});

it("emits nothing when the quick-add read fails with a non-404 error", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockRejectedValue(apiError(500));
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue(undefined as never);
  mockPreferredPlatforms();
  const events = collectEvents();
  const client = renderQuickAdd();

  await chooseFirstQuickAdd(client);

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(notifications.show).toHaveBeenCalled());
  expect(events).toEqual([]);
});

function renderEntryForm(gameId = 42) {
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindOneByIdV1",
  ).mockResolvedValue({ id: gameId, name: `Game ${gameId}` } as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetRelatedGamesV1",
  ).mockResolvedValue({ dlcs: [], expansions: [] } as never);
  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockResolvedValue(undefined as never);

  const client = createQueryClient();
  const router = {
    pathname: "/game/42",
    asPath: "/game/42",
    query: new URLSearchParams(),
    back: vi.fn(),
    push: vi.fn(async () => {}),
  };
  const hooks = {
    useRouter: () => router,
  } as unknown as UIHookRegistry;

  render(
    <UIProvider hooks={hooks}>
      <QueryClientProvider client={client}>
        <MantineProvider>
          <CollectionEntryEditForm gameId={gameId} />
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
  return client;
}

it("emits game_added from the entry form when creating an entry", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockRejectedValue(apiError(404));
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue(undefined as never);
  const events = collectEvents();
  renderEntryForm(42);

  const submit = await screen.findByRole("button", {
    name: "collectionEntry.buttons.add",
  });
  fireEvent.click(submit);

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(events).toHaveLength(1));
  expect(events).toEqual([
    {
      name: "game_added",
      properties: {
        game_id: 42,
        status: CollectionEntry.status.PLANNED,
        surface: "entry_form",
      },
    },
  ]);
});

it("emits nothing from the entry form when updating an entry", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockResolvedValue({
    id: "entry-42",
    gameId: 42,
    status: CollectionEntry.status.PLANNED,
    collections: [],
    ownedPlatforms: [],
    visibility: "public",
    finishedAt: null,
  } as unknown as CollectionEntry);
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue(undefined as never);
  const events = collectEvents();
  renderEntryForm(42);

  const submit = await screen.findByRole("button", {
    name: "collectionEntry.buttons.update",
  });
  fireEvent.click(submit);

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(notifications.show).toHaveBeenCalled());
  expect(events).toEqual([]);
});

it("emits nothing from the entry form when the write fails", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockRejectedValue(apiError(404));
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerCreateOrUpdateV1",
  ).mockRejectedValue(new Error("write failed"));
  const events = collectEvents();
  renderEntryForm(42);

  const submit = await screen.findByRole("button", {
    name: "collectionEntry.buttons.add",
  });
  fireEvent.click(submit);

  await waitFor(() => expect(notifications.show).toHaveBeenCalled());
  expect(events).toEqual([]);
});

it("emits nothing from the entry form when the entry query failed", async () => {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockRejectedValue(apiError(500));
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue(undefined as never);
  const events = collectEvents();
  renderEntryForm(42);

  const submit = await screen.findByRole("button", {
    name: "collectionEntry.buttons.add",
  });
  fireEvent.click(submit);

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(notifications.show).toHaveBeenCalled());
  expect(events).toEqual([]);
});

function onboardingPick(
  gameId: number,
  status: OnboardingPick["status"],
): OnboardingPick {
  return {
    gameId,
    name: `Game ${gameId}`,
    coverUrl: null,
    heroUrl: null,
    genres: [],
    status,
    isFavorite: false,
    existing: null,
    isStatusConfirmed: true,
  };
}

it("emits game_added only for onboarding entries the call created", async () => {
  const saveSpy = vi
    .spyOn(OnboardingService, "onboardingControllerSaveGamesV1")
    .mockResolvedValue({
      savedCount: 2,
      totalGames: 3,
      createdGameIds: [1, 3],
    });
  const events = collectEvents();
  const client = createQueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useSaveOnboardingGames(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync([
      onboardingPick(1, "playing"),
      onboardingPick(2, "finished"),
      onboardingPick(3, "planned"),
    ]);
  });

  expect(saveSpy).toHaveBeenCalledTimes(1);
  expect(events).toEqual([
    {
      name: "game_added",
      properties: { game_id: 1, status: "playing", surface: "onboarding" },
    },
    {
      name: "game_added",
      properties: { game_id: 3, status: "planned", surface: "onboarding" },
    },
  ]);
});
