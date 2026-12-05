// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React, { useEffect } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MantineProvider } from "@mantine/core";
import {
  CollectionEntryListItemDto,
  CollectionsEntriesService,
  Game,
  GameRepositoryService,
  LibraryView,
  LibraryViewsService,
  PlaytimeService,
  ReviewsService,
} from "@repo/wrapper/server";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import type { UIHookRegistry } from "../../../../../../packages/ui/src/context/registry";
import {
  LibraryProvider,
  useLibrary,
} from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryGamePanel } from "../../../../../../packages/ui/src/components/library/panel/LibraryGamePanel";
import { setProjectContext } from "../../../../../../packages/ui/src/util/projectContext";

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "owner-1" }),
);

vi.mock(
  "../../../../../../packages/ui/src/components/game/hooks/useGameCoverRequest",
  () => ({
    useGameCoverRequest: () => ({ fields: {}, keyPart: undefined }),
  }),
);

const localeMock = vi.hoisted(() => ({ language: "en" }));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      language: localeMock.language,
      resolvedLanguage: localeMock.language,
    },
  }),
}));

const MockLink = ({ children, ...props }: React.ComponentProps<"a">) => (
  <a {...props}>{children}</a>
);

const push = vi.fn(async () => {});

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: "/library/owner-1",
    query: new URLSearchParams(),
    back: vi.fn(),
    push,
  };
  const hooks = {
    useRouter: () => router,
  } as unknown as UIHookRegistry;

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <UIProvider presenters={{ Link: MockLink }} hooks={hooks}>
        <QueryClientProvider client={client}>
          <MantineProvider>{children}</MantineProvider>
        </QueryClientProvider>
      </UIProvider>
    );
  };
}

const entry: CollectionEntryListItemDto = {
  id: "entry-1",
  gameId: 1029,
  game: { id: 1029, name: "Elden Ring" } as Game,
  collections: [
    { id: "collection-1", name: "Backlog", libraryUserId: "owner-1" } as never,
  ],
  collectionsMap: [],
  ownedPlatforms: [
    {
      id: 6,
      name: "PC (Microsoft Windows)",
      abbreviation: "PC",
    } as never,
  ],
  isFavorite: false,
  status: CollectionEntryListItemDto.status.PLAYING,
  visibility: CollectionEntryListItemDto.visibility.PUBLIC,
  library: {} as never,
  libraryUserId: "owner-1",
  finishedAt: null,
  startedAt: null,
  droppedAt: null,
  plannedAt: null,
  createdAt: "2026-01-05T12:00:00.000Z",
  updatedAt: "2026-01-05T12:00:00.000Z",
  rating: 4.5,
  playtimeSeconds: 7200,
};

const game = {
  id: 1029,
  name: "Elden Ring",
  firstReleaseDate: "2022-02-25T00:00:00.000Z",
  genres: [{ id: 12, name: "RPG" }],
  involvedCompanies: [
    {
      developer: true,
      company: { id: 1, name: "FromSoftware" },
    },
  ],
} as Game;

function PanelHost({
  hostEntry = entry,
}: {
  hostEntry?: CollectionEntryListItemDto;
}) {
  const { openPanel, panelEntry } = useLibrary();

  useEffect(() => {
    openPanel(hostEntry);
  }, [openPanel, hostEntry]);

  return panelEntry ? <LibraryGamePanel /> : null;
}

beforeEach(() => {
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });
  push.mockClear();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 1 });
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([] as LibraryView[]);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([game]);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindOneByIdV1",
  ).mockResolvedValue(game);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindEntryByIdV1",
  ).mockResolvedValue(entry as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerGetIconsForOwnedPlatformsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    PlaytimeService,
    "playtimeControllerFindAllByUserIdAndGameIdV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockResolvedValue(null as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localeMock.language = "en";
});

it("posts startedAt with the full entry body when the start date changes", async () => {
  const createSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    )
    .mockResolvedValue({
      ...entry,
      startedAt: "2022-02-02T00:00:00.000Z",
    } as never);

  render(
    <LibraryProvider ownerId="owner-1">
      <PanelHost />
    </LibraryProvider>,
    { wrapper: createWrapper() },
  );

  const trigger = await screen.findByLabelText(/library.panel.started/i);
  fireEvent.click(trigger);

  const dropdown = await waitFor(() => {
    const element = document.querySelector<HTMLElement>(
      "[data-dates-dropdown]",
    );
    if (!element) throw new Error("date picker did not open");
    return element;
  });
  const clickLevel = () => {
    const level = dropdown.querySelector<HTMLButtonElement>(
      ".mantine-DatePickerInput-calendarHeaderLevel",
    );
    if (!level) throw new Error("date picker level control missing");
    fireEvent.click(level);
  };
  const clickControl = (selector: string, text: string) => {
    const control = [
      ...dropdown.querySelectorAll<HTMLButtonElement>(selector),
    ].find((button) => button.textContent?.trim() === text);
    if (!control) throw new Error(`date picker control ${text} missing`);
    fireEvent.click(control);
  };

  // December 2026 (current month) → months of 2026 → decade → 2022.
  clickLevel();
  clickLevel();
  clickControl(".mantine-DatePickerInput-yearsListControl", "2022");
  clickControl(".mantine-DatePickerInput-monthsListControl", "Feb");
  const day = dropdown.querySelector<HTMLButtonElement>(
    '[aria-label="2 February 2022"]',
  );
  if (!day) throw new Error("date picker day 2 February 2022 missing");
  fireEvent.click(day);

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));

  const body = createSpy.mock.calls[0][0];
  expect(body.gameId).toBe(1029);
  expect(body.collectionIds).toEqual(["collection-1"]);
  expect(body.platformIds).toEqual([6]);
  expect(body.status).toBe("playing");
  expect(body.finishedAt).toBeNull();
  expect(body.startedAt).toMatch(/^2022-02-02/);
});

it("shows the localized dates inside their boxes", async () => {
  render(
    <LibraryProvider ownerId="owner-1">
      <PanelHost
        hostEntry={{
          ...entry,
          startedAt: "2022-02-02T12:00:00.000Z",
          finishedAt: "2022-04-25T12:00:00.000Z",
        }}
      />
    </LibraryProvider>,
    { wrapper: createWrapper() },
  );

  const started = await screen.findByText("Feb 02, 2022");
  const finished = screen.getByText("Apr 25, 2022");

  // The label lives inside the same framed box as the date (W4).
  const startedBox = screen
    .getByText("library.panel.started")
    .closest('[data-slot="library-panel-date"]');
  const finishedBox = screen
    .getByText("library.panel.finished")
    .closest('[data-slot="library-panel-date"]');

  expect(startedBox).toContainElement(started);
  expect(finishedBox).toContainElement(finished);
  expect(started).not.toHaveTextContent("2022-02-02");
});

it("formats the panel dates in the pt-BR locale", async () => {
  localeMock.language = "pt-BR";

  render(
    <LibraryProvider ownerId="owner-1">
      <PanelHost
        hostEntry={{
          ...entry,
          startedAt: "2022-02-02T12:00:00.000Z",
          finishedAt: "2022-04-25T12:00:00.000Z",
        }}
      />
    </LibraryProvider>,
    { wrapper: createWrapper() },
  );

  expect(await screen.findByText("02 fev 2022")).toBeInTheDocument();
  expect(screen.getByText("25 abr 2022")).toBeInTheDocument();
});
