// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React, { useEffect } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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

/** Minimal matchMedia stub so the library breakpoint resolves predictably. */
function mockViewport(breakpoint: "desktop" | "mobile") {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches:
      breakpoint === "mobile"
        ? query.includes("max-width: 47.99em")
        : query.includes("min-width: 80em"),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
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
  isJournalPrivate: false,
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

function renderPanel(hostEntry: CollectionEntryListItemDto = entry) {
  render(
    <LibraryProvider ownerId="owner-1">
      <PanelHost hostEntry={hostEntry} />
    </LibraryProvider>,
    { wrapper: createWrapper() },
  );
}

beforeEach(() => {
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });
  push.mockClear();
  mockViewport("desktop");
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
    CollectionsEntriesService,
    "collectionsEntriesControllerCreateOrUpdateV1",
  ).mockResolvedValue(entry as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerChangeFavoriteStatusV1",
  ).mockResolvedValue(undefined as never);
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

it("opens the entry page from the single 'Abrir página' link", async () => {
  renderPanel();

  const link = await screen.findByRole("link", {
    name: "library.entryPage.openPage",
  });
  expect(link).toHaveAttribute(
    "href",
    "/library/owner-1/collection/entry/entry-1",
  );

  fireEvent.click(link);

  await waitFor(() =>
    expect(push).toHaveBeenCalledWith(
      "/library/owner-1/collection/entry/entry-1",
    ),
  );
});

it("renders the W9′ record layout", async () => {
  renderPanel();

  // Status select painted for the current status + favorite icon button.
  const statusTrigger = await screen.findByRole("button", {
    name: /library\.actions\.changeStatus/,
  });
  expect(statusTrigger).toHaveTextContent("library.status.playing");
  expect(
    screen.getByRole("button", { name: "library.actions.addToFavorites" }),
  ).toBeInTheDocument();

  // The shared record body replaces the old duplicated status/playtime blocks.
  expect(
    screen.getByText("library.entryPage.record.dates"),
  ).toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.record.platforms"),
  ).toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.record.collections"),
  ).toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.record.privacy"),
  ).toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.record.visibleHelper"),
  ).toBeInTheDocument();
  expect(
    screen.queryByText("library.panel.sections.playtime"),
  ).not.toBeInTheDocument();

  // Review excerpt slot between "Coleções" and "Privacidade".
  expect(
    screen.getByText("library.entryPage.review.ownTitle"),
  ).toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.review.emptyOwner"),
  ).toBeInTheDocument();

  // Footer: remove + save indicator.
  expect(
    screen.getByRole("button", { name: "library.entryPage.record.remove" }),
  ).toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.record.saved"),
  ).toBeInTheDocument();

  // Privacy switch reflects a public entry.
  expect(
    screen.getByRole("switch", {
      name: "library.entryPage.record.visibleOnProfile",
    }),
  ).toBeChecked();
});

it("changes the status from the top select", async () => {
  const createSpy = vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerCreateOrUpdateV1",
  );
  createSpy.mockResolvedValue({
    ...entry,
    status: CollectionEntryListItemDto.status.FINISHED,
  } as never);

  renderPanel();

  fireEvent.click(
    await screen.findByRole("button", {
      name: /library\.actions\.changeStatus/,
    }),
  );

  fireEvent.click(
    await screen.findByRole("menuitem", { name: "library.status.finished" }),
  );

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  expect(createSpy.mock.calls[0][0].status).toBe("finished");
  expect(
    screen.getByRole("button", { name: /library\.actions\.changeStatus/ }),
  ).toHaveTextContent("library.status.finished");
});

it("toggles the favorite from the icon button", async () => {
  const favoriteSpy = vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerChangeFavoriteStatusV1",
  );

  renderPanel();

  fireEvent.click(
    await screen.findByRole("button", {
      name: "library.actions.addToFavorites",
    }),
  );

  await waitFor(() =>
    expect(favoriteSpy).toHaveBeenCalledWith(1029, { isFavorite: true }),
  );
});

it("renders the panel inside a bottom-sheet modal on mobile", async () => {
  mockViewport("mobile");
  renderPanel();

  const dialog = await screen.findByRole("dialog");
  expect(
    within(dialog).getByText("library.entryPage.openPage"),
  ).toBeInTheDocument();
  expect(within(dialog).getByText("Elden Ring")).toBeInTheDocument();
  expect(
    within(dialog).getByRole("button", { name: "library.panel.close" }),
  ).toBeInTheDocument();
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

  renderPanel();

  const trigger = await screen.findByLabelText(
    /library.entryPage.record.started/i,
  );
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
  renderPanel({
    ...entry,
    startedAt: "2022-02-02T12:00:00.000Z",
    finishedAt: "2022-04-25T12:00:00.000Z",
  });

  const started = await screen.findByText("Feb 02, 2022");
  const finished = screen.getByText("Apr 25, 2022");

  // The label lives inside the same framed box as the date (W9′).
  const startedBox = screen
    .getByText("library.entryPage.record.started")
    .closest('[data-slot="entry-record-date"]');
  const finishedBox = screen
    .getByText("library.entryPage.record.finished")
    .closest('[data-slot="entry-record-date"]');

  expect(startedBox).toContainElement(started);
  expect(finishedBox).toContainElement(finished);
  expect(started).not.toHaveTextContent("2022-02-02");
});

it("formats the panel dates in the pt-BR locale", async () => {
  localeMock.language = "pt-BR";

  renderPanel({
    ...entry,
    startedAt: "2022-02-02T12:00:00.000Z",
    finishedAt: "2022-04-25T12:00:00.000Z",
  });

  expect(await screen.findByText("02 fev 2022")).toBeInTheDocument();
  expect(screen.getByText("25 abr 2022")).toBeInTheDocument();
});
