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
import {
  LibraryProvider,
  useLibrary,
} from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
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

const NAV_CONTEXT_STORAGE_KEY = "gn:library:entry-nav";

const push = vi.fn(
  async (
    _url: string,
    _options?: { replace?: boolean; shallow?: boolean; scroll?: boolean },
  ) => {},
);

function PanelProbe() {
  const { panelEntry } = useLibrary();
  return <div data-testid="panel-entry">{panelEntry?.id ?? ""}</div>;
}

function renderGrid() {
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
  const hooks = { useRouter: () => router } as unknown as UIHookRegistry;

  return render(
    <UIProvider hooks={hooks}>
      <QueryClientProvider client={client}>
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <LibraryProvider ownerId="owner-1">
            <LibraryCoverGrid items={ITEMS} />
            <LibraryBulkActionBar matchingTotal={ITEMS.length} />
            <PanelProbe />
          </LibraryProvider>
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
}

beforeEach(() => {
  setupDom();
  push.mockClear();
  window.sessionStorage.clear();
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

it("opens the entry page on a click and saves the navigation context", () => {
  renderGrid();

  const openButton = screen.getAllByRole("button", {
    name: "library.cover.open",
  })[0];
  fireEvent.click(openButton);

  // One click, one destination: no game panel on desktop.
  expect(screen.getByTestId("panel-entry").textContent).toBe("");
  expect(push).toHaveBeenCalledTimes(1);
  expect(push).toHaveBeenCalledWith(
    "/library/owner-1/collection/entry/entry-1",
  );

  const stored = JSON.parse(
    window.sessionStorage.getItem(NAV_CONTEXT_STORAGE_KEY)!,
  );
  expect(stored.ownerId).toBe("owner-1");
  expect(stored.backLabel).toBe("library.entryPage.allGames");
  expect(stored.backHref).toBe("/library/owner-1");
  expect(stored.entryIds).toEqual(["entry-1", "entry-2"]);
  expect(stored.totalCount).toBe(ITEMS.length);
});

it("opens Quick edit with E instead of navigating", () => {
  renderGrid();

  fireEvent.keyDown(
    screen.getAllByRole("button", { name: "library.cover.open" })[0],
    { key: "e" },
  );

  expect(screen.getByTestId("panel-entry").textContent).toBe("entry-1");
  expect(push).not.toHaveBeenCalled();
});

it("opens Quick edit with Space and prevents the browser default", () => {
  renderGrid();
  const openButton = screen.getAllByRole("button", {
    name: "library.cover.open",
  })[0];

  const notPrevented = fireEvent.keyDown(openButton, { key: " " });

  expect(notPrevented).toBe(false);
  expect(screen.getByTestId("panel-entry").textContent).toBe("entry-1");
  expect(push).not.toHaveBeenCalled();
});

it("ignores Space on another control inside the cover", () => {
  renderGrid();
  const cover = screen.getAllByRole("button", {
    name: "library.cover.open",
  })[0].parentElement!;
  fireEvent.mouseEnter(cover);
  const checkbox = screen.getByRole("checkbox");

  // The checkbox keeps its native Space behaviour: no Quick edit panel.
  fireEvent.keyDown(checkbox, { key: " " });

  expect(screen.getByTestId("panel-entry").textContent).toBe("");
  expect(push).not.toHaveBeenCalled();
});
