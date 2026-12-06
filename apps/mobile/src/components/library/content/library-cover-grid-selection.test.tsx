// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MantineProvider } from "@mantine/core";
import {
  CollectionEntryListItemDto,
  CollectionsEntriesService,
  Game,
  LibraryView,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import type { UIHookRegistry } from "../../../../../../packages/ui/src/context/registry";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryCoverGrid } from "../../../../../../packages/ui/src/components/library/content/LibraryCoverGrid";
import { LibraryBulkActionBar } from "../../../../../../packages/ui/src/components/library/actions/LibraryBulkActionBar";
import type { LibraryItem } from "../../../../../../packages/ui/src/components/library/hooks/useLibraryItems";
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

function entry(id: string, gameId: number, name: string) {
  return {
    id,
    gameId,
    game: { id: gameId, name } as Game,
    collections: [],
    collectionsMap: [],
    ownedPlatforms: [],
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
    rating: null,
    playtimeSeconds: 0,
  };
}

const ITEMS: LibraryItem[] = [
  {
    entry: entry("entry-1", 1029, "Elden Ring"),
    game: { id: 1029, name: "Elden Ring" } as Game,
  },
  {
    entry: entry("entry-2", 1030, "Hades"),
    game: { id: 1030, name: "Hades" } as Game,
  },
];

function renderGrid() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: "/library/owner-1",
    query: new URLSearchParams(),
    back: vi.fn(),
    push: vi.fn(async () => {}),
  };
  const hooks = { useRouter: () => router } as unknown as UIHookRegistry;

  return render(
    <UIProvider hooks={hooks}>
      <QueryClientProvider client={client}>
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <LibraryProvider ownerId="owner-1">
            <LibraryCoverGrid items={ITEMS} />
            <LibraryBulkActionBar matchingTotal={ITEMS.length} />
          </LibraryProvider>
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
}

beforeEach(() => {
  setupDom();
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: ITEMS.length });
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([] as LibraryView[]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("enters the selection mode when a cover checkbox is checked", () => {
  const { container } = renderGrid();

  // The first checkbox only exists on the hovered cover while browsing.
  expect(screen.queryByRole("checkbox")).toBeNull();

  const firstCover = container.querySelector(
    '[data-slot="library-cover-open"]',
  )?.parentElement;
  expect(firstCover).toBeTruthy();
  fireEvent.mouseEnter(firstCover!);

  fireEvent.click(screen.getByRole("checkbox"));

  expect(
    container.querySelector('[data-slot="library-bulk-action-bar"]'),
  ).toBeTruthy();
  expect(screen.getByText("library.bulk.selectedLabel")).toBeInTheDocument();
  // Selection mode reveals the checkbox on every owner cover.
  expect(screen.getAllByRole("checkbox")).toHaveLength(ITEMS.length);
  expect(
    container.querySelector('[data-slot="library-cover-card"]'),
  ).toHaveAttribute("data-selected", "true");
});
