// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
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
  BulkCollectionsActionDto,
  CollectionEntryListItemDto,
  CollectionsEntriesService,
  LibrariesService,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryAddToCollectionPicker } from "../../../../../../packages/ui/src/components/library/actions/LibraryAddToCollectionPicker";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "pt-BR", resolvedLanguage: "pt-BR" },
  }),
}));

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "viewer-1" }),
);

function entry(
  id: string,
  collectionIds: string[],
): CollectionEntryListItemDto {
  return {
    id,
    gameId: Number(id.replace(/\D/g, "")) + 1,
    libraryUserId: "viewer-1",
    status: CollectionEntryListItemDto.status.PLAYING,
    visibility: CollectionEntryListItemDto.visibility.PUBLIC,
    isFavorite: false,
    rating: null,
    playtimeSeconds: 0,
    ownedPlatforms: [],
    collections: collectionIds.map((collectionId) => ({ id: collectionId })),
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    finishedAt: null,
    startedAt: null,
    droppedAt: null,
    plannedAt: null,
    game: { id: 1, name: "Game" },
  } as unknown as CollectionEntryListItemDto;
}

const ENTRIES = [
  entry("e1", ["c1", "c2"]),
  entry("e2", ["c2"]),
  entry("e3", ["c2"]),
];

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function renderPicker(
  client: QueryClient,
  items: typeof ENTRIES = ENTRIES,
  { withProvider = true }: { withProvider?: boolean } = {},
) {
  const picker = (
    <LibraryAddToCollectionPicker
      entryIds={items.map((item) => item.id)}
      entries={items}
    />
  );
  const router = {
    pathname: "/library/viewer-1",
    asPath: "/library/viewer-1",
    query: new URLSearchParams(),
    back: vi.fn(),
    push: vi.fn(async () => {}),
  };

  return render(
    <UIProvider hooks={{ useRouter: () => router }}>
      <QueryClientProvider client={client}>
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          {withProvider ? (
            <LibraryProvider ownerId="viewer-1">{picker}</LibraryProvider>
          ) : (
            picker
          )}
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
}

beforeEach(() => {
  setupDom();
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({
    total: 3,
    collections: [
      { collectionId: "c1", count: 24, gameIds: [] },
      { collectionId: "c2", count: 6, gameIds: [] },
    ],
  });
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "viewer-1",
    collections: [
      { id: "c1", name: "Soulslike" },
      { id: "c2", name: "Backlog curto" },
    ],
  } as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("shows a mixed state for a collection that only part of the selection is in", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 2 });

  renderPicker(client);

  const mixedCheckbox = (await screen.findByRole("checkbox", {
    name: /Soulslike/,
  })) as HTMLInputElement;

  expect(mixedCheckbox.indeterminate).toBe(true);
  expect(mixedCheckbox.checked).toBe(false);

  const checkedCheckbox = screen.getByRole("checkbox", {
    name: /Backlog curto/,
  }) as HTMLInputElement;
  expect(checkedCheckbox.checked).toBe(true);
  expect(checkedCheckbox.indeterminate).toBe(false);

  expect(screen.getByText("24")).toBeInTheDocument();
  expect(screen.getByText("6")).toBeInTheDocument();

  fireEvent.click(mixedCheckbox);

  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  expect(bulkSpy.mock.calls[0][0]).toEqual({
    entryIds: ["e1", "e2", "e3"],
    action: {
      type: BulkCollectionsActionDto.type.COLLECTIONS,
      addCollectionIds: ["c1"],
    },
  });
});

it("refreshes the checkbox when the library listing is refetched", async () => {
  const client = createClient();
  const items = [entry("e2", ["c2"])];
  renderPicker(client, items);

  const checkbox = (await screen.findByRole("checkbox", {
    name: /Soulslike/,
  })) as HTMLInputElement;
  expect(checkbox.checked).toBe(false);

  // What the invalidated listing looks like after a collection add.
  client.setQueryData(["library", "entries", "library", "viewer-1"], {
    pages: [{ data: [entry("e2", ["c1", "c2"])], pagination: {} }],
    pageParams: [0],
  });

  await waitFor(() => expect(checkbox.checked).toBe(true));
});

it("removes the whole selection when a fully checked collection is unchecked", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 3 });

  renderPicker(client);

  const checkedCheckbox = (await screen.findByRole("checkbox", {
    name: /Backlog curto/,
  })) as HTMLInputElement;

  fireEvent.click(checkedCheckbox);

  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  expect(bulkSpy.mock.calls[0][0]).toEqual({
    entryIds: ["e1", "e2", "e3"],
    action: {
      type: BulkCollectionsActionDto.type.COLLECTIONS,
      removeCollectionIds: ["c2"],
    },
  });
});

it("works on the viewer's own library outside a LibraryProvider", async () => {
  const client = createClient();
  // The listing is not mounted on Home, so its cache can be older than the
  // entry the host passes in.
  client.setQueryData(["library", "entries", "library", "viewer-1"], {
    pages: [{ data: [entry("e2", ["c2"])], pagination: {} }],
    pageParams: [0],
  });
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  renderPicker(client, [entry("e2", ["c1"])], { withProvider: false });

  const soulslike = (await screen.findByRole("checkbox", {
    name: /Soulslike/,
  })) as HTMLInputElement;
  expect(soulslike.checked).toBe(true);
  const backlog = screen.getByRole("checkbox", {
    name: /Backlog curto/,
  }) as HTMLInputElement;
  expect(backlog.checked).toBe(false);
  expect(await screen.findByText("24")).toBeInTheDocument();

  fireEvent.click(backlog);
  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  expect(bulkSpy.mock.calls[0][0]).toEqual({
    entryIds: ["e2"],
    action: {
      type: BulkCollectionsActionDto.type.COLLECTIONS,
      addCollectionIds: ["c2"],
    },
  });
});
