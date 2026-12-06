// @vitest-environment jsdom
import React from "react";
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
  CollectionEntriesPaginatedResponseDto,
  CollectionEntryListItemDto,
  CollectionsEntriesService,
  Game,
  GamePlatform,
  GameRepositoryService,
  LibraryView,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import type { UIHookRegistry } from "../../../../../../packages/ui/src/context/registry";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryTable } from "../../../../../../packages/ui/src/components/library/content/LibraryTable";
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

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.column ? `${key} ${String(options.column)}` : key,
    i18n: { language: "en", resolvedLanguage: "en" },
  }),
}));

const push = vi.fn(async () => {});

function createRouter(query: string, pathname = "/library/owner-1") {
  return {
    pathname,
    asPath: `${pathname}${query ? `?${query}` : ""}`,
    query: new URLSearchParams(query),
    back: vi.fn(),
    push,
  };
}

function createWrapper(query: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createRouter(query);
  const hooks = {
    useRouter: () => router,
  } as unknown as UIHookRegistry;

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <UIProvider hooks={hooks}>
        <QueryClientProvider client={client}>
          <MantineProvider>{children}</MantineProvider>
        </QueryClientProvider>
      </UIProvider>
    );
  };
}

function entry(id: string, gameId: number): CollectionEntryListItemDto {
  return {
    id,
    gameId,
    game: { id: gameId, name: `Game ${gameId}` } as Game,
    collections: [],
    collectionsMap: [],
    ownedPlatforms: [],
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
    rating: null,
    playtimeSeconds: 0,
  };
}

function page(): CollectionEntriesPaginatedResponseDto {
  return {
    data: [entry("entry-1", 1029)],
    pagination: { totalItems: 1, totalPages: 1, hasNextPage: false },
  };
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
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByLibraryIdV1",
  ).mockResolvedValue(page());
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerGetIconsForOwnedPlatformsV1",
  ).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("sorts by playtime when the playtime header is clicked", async () => {
  render(
    <LibraryProvider ownerId="owner-1">
      <LibraryTable />
    </LibraryProvider>,
    { wrapper: createWrapper("") },
  );

  const header = await screen.findByRole("button", {
    name: /library.columns.playtime/i,
  });
  fireEvent.click(header);

  await waitFor(() =>
    expect(push).toHaveBeenCalledWith("/library/owner-1?sort=playtime", {
      replace: true,
      shallow: true,
      scroll: false,
    }),
  );

  // Clicking the active column flips the direction.
  fireEvent.click(header);
  await waitFor(() =>
    expect(push).toHaveBeenLastCalledWith(
      "/library/owner-1?sort=playtime&dir=asc",
      { replace: true, shallow: true, scroll: false },
    ),
  );
});

it("runs the entry shortcut on the focused table row", async () => {
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  render(
    <LibraryProvider ownerId="owner-1">
      <LibraryTable />
    </LibraryProvider>,
    { wrapper: createWrapper("") },
  );

  const row = await screen.findByRole("button", { name: "Game 1029" });
  fireEvent.keyDown(row, { key: "f" });

  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  expect(bulkSpy.mock.calls[0][0]).toMatchObject({
    entryIds: ["entry-1"],
    action: { type: "favorite", isFavorite: true },
  });
});

it("shows the first platform with its icon and folds the rest into a count", async () => {
  const platforms = [
    { id: 6, name: "PC (Microsoft Windows)", abbreviation: "PC" },
    { id: 7, name: "PlayStation 5", abbreviation: "PS5" },
  ] as GamePlatform[];
  vi.mocked(
    CollectionsEntriesService.collectionsEntriesControllerFindAllByLibraryIdV1,
  ).mockResolvedValue({
    data: [{ ...entry("entry-1", 1029), ownedPlatforms: platforms }],
    pagination: { totalItems: 1, totalPages: 1, hasNextPage: false },
  });

  render(
    <LibraryProvider ownerId="owner-1">
      <LibraryTable />
    </LibraryProvider>,
    { wrapper: createWrapper("") },
  );

  const cell = await waitFor(() => {
    const found = document.querySelector<HTMLElement>(
      '[data-slot="library-table-platforms"]',
    );
    expect(found).not.toBeNull();
    return found!;
  });

  expect(cell.textContent).toContain("PC");
  expect(cell.textContent).toContain("+1");
  expect(cell.querySelectorAll("svg")).toHaveLength(1);
  // The full list stays reachable on hover.
  expect(cell.getAttribute("title")).toContain("PS5");
});
