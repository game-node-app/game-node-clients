// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MantineProvider } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ApiError,
  CollectionEntriesPaginatedResponseDto,
  CollectionsEntriesOrderingService,
  CollectionsEntriesService,
  Game,
  GameRepositoryService,
  LibrariesService,
  LibrarySummaryResponseDto,
  LibraryView,
  LibraryViewsService,
} from "@repo/wrapper/server";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import {
  LibraryProvider,
  useLibrary,
} from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryCollectionReorderProvider } from "../../../../../../packages/ui/src/components/library/collection/LibraryCollectionReorderProvider";
import { LibraryCollectionReorderGrid } from "../../../../../../packages/ui/src/components/library/collection/LibraryCollectionReorderGrid";
import { LibraryReorderBanner } from "../../../../../../packages/ui/src/components/library/collection/LibraryReorderBanner";
import { LibraryToolbar } from "../../../../../../packages/ui/src/components/library/desktop/LibraryToolbar";

const auth = vi.hoisted(() => ({ userId: "owner-1" as string | null }));

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => auth.userId }),
);

vi.mock(
  "../../../../../../packages/ui/src/components/game/hooks/useGameCoverRequest",
  () => ({
    useGameCoverRequest: () => ({ fields: {}, keyPart: undefined }),
  }),
);

const push = vi.fn(
  async (
    _url: string,
    _options?: { replace?: boolean; shallow?: boolean; scroll?: boolean },
  ) => {},
);

function entry(
  id: string,
  gameId: number,
  name: string,
): CollectionEntryListItemDto {
  return {
    id,
    gameId,
    game: { id: gameId, name } as Game,
    ownedPlatforms: [],
    collections: [],
    collectionsMap: [],
    isFavorite: false,
    status: "playing",
    visibility: "public",
    libraryUserId: "owner-1",
    finishedAt: null,
    startedAt: null,
    droppedAt: null,
    plannedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    rating: null,
    playtimeSeconds: 0,
  } as unknown as CollectionEntryListItemDto;
}

const ENTRIES = [
  entry("entry-1", 1, "Elden Ring"),
  entry("entry-2", 2, "Hades"),
  entry("entry-3", 3, "Sekiro"),
];

const GAMES = [
  { id: 1, name: "Elden Ring" },
  { id: 2, name: "Hades" },
  { id: 3, name: "Sekiro" },
] as Game[];

const SUMMARY: LibrarySummaryResponseDto = {
  total: 3,
  collections: [{ collectionId: "collection-1", count: 3, gameIds: [1, 2, 3] }],
};

function page(
  entries: CollectionEntryListItemDto[],
): CollectionEntriesPaginatedResponseDto {
  return {
    data: entries,
    pagination: {
      totalItems: entries.length,
      totalPages: 1,
      hasNextPage: false,
    },
  };
}

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const pathname = "/library/owner-1/collection/collection-1";
  const router = {
    pathname,
    asPath: pathname,
    query: new URLSearchParams(),
    back: vi.fn(),
    push,
  };

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <I18nProvider language="pt-BR">
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <UIProvider
            hooks={{ useRouter: () => router }}
            presenters={{
              Link: ({ href, children: linkChildren, ...rest }) => (
                <a href={href} {...rest}>
                  {linkChildren}
                </a>
              ),
            }}
          >
            <QueryClientProvider client={client}>
              {children}
            </QueryClientProvider>
          </UIProvider>
        </MantineProvider>
      </I18nProvider>
    );
  };
}

function ReorderHarness() {
  const { reorderMode } = useLibrary();

  if (!reorderMode) {
    return <div data-testid="reorder-exited" />;
  }

  return (
    <>
      <LibraryReorderBanner />
      <LibraryCollectionReorderGrid />
    </>
  );
}

function renderReorder() {
  render(
    <LibraryProvider
      ownerId="owner-1"
      collectionId="collection-1"
      initialReorderMode
    >
      <LibraryCollectionReorderProvider>
        <ReorderHarness />
      </LibraryCollectionReorderProvider>
    </LibraryProvider>,
    { wrapper: createWrapper() },
  );
}

function renderedOrder() {
  return Array.from(
    document.querySelectorAll('[data-slot="library-reorder-item"]'),
  ).map((element) => element.getAttribute("data-entry-id"));
}

function renderedOrderNumbers() {
  return Array.from(
    document.querySelectorAll('[data-slot="library-cover-order"]'),
  ).map((element) => element.textContent);
}

beforeEach(() => {
  setupDom();
  push.mockClear();
  auth.userId = "owner-1";
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByCollectionIdV1",
  ).mockResolvedValue(page(ENTRIES));
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue(SUMMARY);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue(GAMES);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({ userId: "owner-1", collections: [] } as never);
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([] as LibraryView[]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("collection reorder mode", () => {
  it("reads the whole collection in custom order, pages of 1000", async () => {
    const listing = vi.mocked(
      CollectionsEntriesService.collectionsEntriesControllerFindAllByCollectionIdV1,
    );
    renderReorder();

    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-2", "entry-3"]),
    );

    expect(listing).toHaveBeenCalledWith(
      "collection-1",
      expect.objectContaining({
        orderBy: { userCustom: "ASC" },
        offset: 0,
        limit: 1000,
      }),
    );
    expect(renderedOrderNumbers()).toEqual(["1", "2", "3"]);
    expect(
      document.querySelectorAll('[data-slot="library-cover-drag-handle"]'),
    ).toHaveLength(3);
  });

  it("loads every page of the collection before enabling the save", async () => {
    const listing = vi.mocked(
      CollectionsEntriesService.collectionsEntriesControllerFindAllByCollectionIdV1,
    );
    listing
      .mockResolvedValueOnce({
        data: [ENTRIES[0]],
        pagination: { totalItems: 2, totalPages: 2, hasNextPage: true },
      })
      .mockResolvedValueOnce({
        data: [ENTRIES[1]],
        pagination: { totalItems: 2, totalPages: 2, hasNextPage: false },
      });

    renderReorder();

    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-2"]),
    );
    expect(listing).toHaveBeenNthCalledWith(
      2,
      "collection-1",
      expect.objectContaining({ offset: 1000, limit: 1000 }),
    );
  });

  it("moves the focused cover 3 to position 2 with Alt + Left and renumbers", async () => {
    renderReorder();
    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-2", "entry-3"]),
    );

    const items = document.querySelectorAll(
      '[data-slot="library-reorder-item"]',
    );
    const third = items[2] as HTMLElement;
    third.focus();
    expect(document.activeElement).toBe(third);

    fireEvent.keyDown(third, { key: "ArrowLeft", altKey: true });

    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-3", "entry-2"]),
    );
    expect(renderedOrderNumbers()).toEqual(["1", "2", "3"]);
    expect(document.activeElement).toBe(third);
  });

  it("undoes the last move and keeps the button disabled when empty", async () => {
    renderReorder();
    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-2", "entry-3"]),
    );

    const undo = screen.getByRole("button", { name: "Desfazer" });
    expect(undo).toBeDisabled();

    const items = document.querySelectorAll(
      '[data-slot="library-reorder-item"]',
    );
    fireEvent.keyDown(items[2] as HTMLElement, {
      key: "ArrowLeft",
      altKey: true,
    });
    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-3", "entry-2"]),
    );

    fireEvent.click(undo);

    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-2", "entry-3"]),
    );
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeDisabled();
  });

  it("sends every id in the new order and leaves reorder mode", async () => {
    const save = vi
      .spyOn(
        CollectionsEntriesOrderingService,
        "collectionsOrderingControllerSaveCollectionOrderV1",
      )
      .mockResolvedValue(undefined);
    renderReorder();
    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-2", "entry-3"]),
    );

    const items = document.querySelectorAll(
      '[data-slot="library-reorder-item"]',
    );
    fireEvent.keyDown(items[2] as HTMLElement, {
      key: "ArrowLeft",
      altKey: true,
    });
    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-3", "entry-2"]),
    );

    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));

    await waitFor(() =>
      expect(save).toHaveBeenCalledWith("collection-1", {
        entryIds: ["entry-1", "entry-3", "entry-2"],
      }),
    );
    expect(await screen.findByTestId("reorder-exited")).toBeInTheDocument();
  });

  it("saves the same order from the toolbar Concluir", async () => {
    const save = vi
      .spyOn(
        CollectionsEntriesOrderingService,
        "collectionsOrderingControllerSaveCollectionOrderV1",
      )
      .mockResolvedValue(undefined);

    render(
      <LibraryProvider
        ownerId="owner-1"
        collectionId="collection-1"
        initialReorderMode
      >
        <LibraryCollectionReorderProvider>
          <LibraryToolbar />
        </LibraryCollectionReorderProvider>
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    const done = await screen.findByRole("button", { name: "Concluir" });
    await waitFor(() => expect(done).not.toBeDisabled());
    fireEvent.click(done);

    await waitFor(() =>
      expect(save).toHaveBeenCalledWith("collection-1", {
        entryIds: ["entry-1", "entry-2", "entry-3"],
      }),
    );
  });

  it("keeps reorder mode and reloads the server order on a 409", async () => {
    const conflict = new ApiError(
      {} as never,
      { url: "", status: 409, statusText: "Conflict", body: null } as never,
      "conflict",
    );
    vi.spyOn(
      CollectionsEntriesOrderingService,
      "collectionsOrderingControllerSaveCollectionOrderV1",
    ).mockRejectedValue(conflict);
    const listing = vi.mocked(
      CollectionsEntriesService.collectionsEntriesControllerFindAllByCollectionIdV1,
    );
    listing
      .mockResolvedValueOnce(page(ENTRIES))
      .mockResolvedValueOnce(page([ENTRIES[2], ENTRIES[0], ENTRIES[1]]));
    const show = vi.spyOn(notifications, "show");

    renderReorder();
    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-2", "entry-3"]),
    );

    const items = document.querySelectorAll(
      '[data-slot="library-reorder-item"]',
    );
    fireEvent.keyDown(items[2] as HTMLElement, {
      key: "ArrowLeft",
      altKey: true,
    });
    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-1", "entry-3", "entry-2"]),
    );

    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));

    await waitFor(() =>
      expect(renderedOrder()).toEqual(["entry-3", "entry-1", "entry-2"]),
    );
    expect(
      screen.getByText(/Modo reordenar: arraste as capas/),
    ).toBeInTheDocument();
    expect(show).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining("A ordem foi recarregada"),
      }),
    );
    expect(listing).toHaveBeenCalledTimes(2);
  });
});
