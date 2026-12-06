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
  GameRepositoryService,
  LibrariesService,
  LibraryView,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import type { UIHookRegistry } from "../../../../../../packages/ui/src/context/registry";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryGroupedSections } from "../../../../../../packages/ui/src/components/library/content/LibraryGroupedSections";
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
    t: (key: string) => key,
    i18n: { language: "en", resolvedLanguage: "en" },
  }),
}));

const push = vi.fn(async () => {});

function createWrapper(query: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: `/library/owner-1?${query}`,
    query: new URLSearchParams(query),
    back: vi.fn(),
    push,
  };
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
  ).mockResolvedValue({
    total: 5,
    statuses: [
      { value: "playing", count: 3 },
      { value: "finished", count: 2 },
    ],
  });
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
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetResourceV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "owner-1",
    collections: [],
    createdAt: "",
    updatedAt: "",
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("applies the group value and clears the grouping on View all", async () => {
  render(
    <LibraryProvider ownerId="owner-1">
      <LibraryGroupedSections />
    </LibraryProvider>,
    { wrapper: createWrapper("group=status") },
  );

  const viewAll = await screen.findAllByRole("button", {
    name: /library.groups.viewAll/i,
  });
  fireEvent.click(viewAll[0]);

  await waitFor(() =>
    expect(push).toHaveBeenCalledWith("/library/owner-1?status=playing", {
      replace: true,
      shallow: true,
      scroll: false,
    }),
  );
});

it("renders a single row of covers per section on mobile", async () => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === "(max-width: 47.99em)",
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  const entries = Array.from({ length: 5 }, (_, index) =>
    entry(`entry-${index}`, 1029 + index),
  );
  vi.mocked(
    CollectionsEntriesService.collectionsEntriesControllerFindAllByLibraryIdV1,
  ).mockResolvedValue({
    data: entries,
    pagination: {
      totalItems: entries.length,
      totalPages: 1,
      hasNextPage: false,
    },
  });

  render(
    <LibraryProvider ownerId="owner-1">
      <LibraryGroupedSections />
    </LibraryProvider>,
    { wrapper: createWrapper("group=status") },
  );

  await waitFor(() =>
    expect(
      document.querySelectorAll('[data-slot="library-cover-grid"]'),
    ).toHaveLength(2),
  );

  for (const grid of document.querySelectorAll<HTMLElement>(
    '[data-slot="library-cover-grid"]',
  )) {
    // The mobile grid defaults to 3 columns: only that row is rendered.
    expect(
      grid.querySelectorAll('[data-slot="library-cover-grid-item"]'),
    ).toHaveLength(3);
  }
});
