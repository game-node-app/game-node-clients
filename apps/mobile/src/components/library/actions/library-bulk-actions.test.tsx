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
  BulkFavoriteActionDto,
  BulkRemoveActionDto,
  CollectionsEntriesService,
  LibraryViewsService,
} from "@repo/wrapper/server";
import type { BulkCollectionEntriesDto } from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import {
  LibraryProvider,
  useLibrary,
} from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryBulkActionBar } from "../../../../../../packages/ui/src/components/library/actions/LibraryBulkActionBar";
import {
  buildLibrarySelectionBulkBody,
  toLibrarySelectionFilters,
} from "../../../../../../packages/ui/src/components/library/actions/librarySelectionBulk";
import { createLibraryQuery } from "../../../../../../packages/ui/src/components/library/state/libraryQuery";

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

const push = vi.fn(async () => {});

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function SelectionHarness() {
  const {
    setSelectionMode,
    toggleSelectedEntry,
    selectAllMatching,
    selectionMode,
    selection,
  } = useLibrary();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSelectionMode(true);
          toggleSelectedEntry("entry-1");
          toggleSelectedEntry("entry-2");
        }}
      >
        select-two
      </button>
      <button type="button" onClick={selectAllMatching}>
        select-all-matching
      </button>
      <span data-testid="selection-mode">{String(selectionMode)}</span>
      <span data-testid="selection">
        {JSON.stringify({
          ids: selection.entryIds,
          all: selection.allMatching,
        })}
      </span>
      <LibraryBulkActionBar matchingTotal={248} />
    </>
  );
}

function renderBar(client: QueryClient) {
  const router = {
    pathname: "/library/viewer-1",
    asPath: "/library/viewer-1",
    query: new URLSearchParams(),
    back: vi.fn(),
    push,
  };

  return render(
    <UIProvider hooks={{ useRouter: () => router }}>
      <QueryClientProvider client={client}>
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <LibraryProvider ownerId="viewer-1">
            <SelectionHarness />
          </LibraryProvider>
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
}

beforeEach(() => {
  setupDom();
  push.mockClear();
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 248 });
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("builds the bulk body with ids, or with filters without sort and paging", () => {
  const query = {
    ...createLibraryQuery(),
    sort: "title" as const,
    dir: "asc" as const,
  };
  const filters = toLibrarySelectionFilters(query);
  const action = {
    type: BulkFavoriteActionDto.type.FAVORITE,
    isFavorite: true,
  };

  expect(
    buildLibrarySelectionBulkBody(
      { entryIds: ["entry-1", "entry-2"], allMatching: false, filters },
      action,
    ),
  ).toEqual({ entryIds: ["entry-1", "entry-2"], action });

  const allMatchingBody = buildLibrarySelectionBulkBody(
    { entryIds: [], allMatching: true, filters },
    action,
  );
  const allMatchingFilters = allMatchingBody.filters!;

  expect(allMatchingBody.entryIds).toBeUndefined();
  expect(allMatchingFilters).toBeDefined();
  expect(allMatchingFilters).not.toHaveProperty("orderBy");
  expect(allMatchingFilters).not.toHaveProperty("limit");
  expect(allMatchingFilters).not.toHaveProperty("offset");
  expect(allMatchingFilters).not.toHaveProperty("sort");
  expect(allMatchingFilters).not.toHaveProperty("dir");

  expect(
    toLibrarySelectionFilters({ ...createLibraryQuery(), scope: "favorites" })
      .isFavorite,
  ).toBe(true);
  expect(
    toLibrarySelectionFilters(createLibraryQuery(), { collectionId: "c1" })
      .collectionIds,
  ).toEqual(["c1"]);
});

it("favorites the explicit selection and sends only entryIds", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 2 });

  renderBar(client);
  fireEvent.click(screen.getByText("select-two"));

  await waitFor(() =>
    expect(screen.getByTestId("selection-mode")).toHaveTextContent("true"),
  );

  fireEvent.click(screen.getByText("library.bulk.favorite"));

  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  const body = bulkSpy.mock.calls[0][0] as BulkCollectionEntriesDto;
  expect(body).toEqual({
    entryIds: ["entry-1", "entry-2"],
    action: {
      type: BulkFavoriteActionDto.type.FAVORITE,
      isFavorite: true,
    },
  });
  expect(body).not.toHaveProperty("filters");
});

it("uses filters for 'select all N' without orderBy, limit or offset", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 248 });

  renderBar(client);
  fireEvent.click(screen.getByText("select-two"));
  fireEvent.click(screen.getByText("library.bulk.selectAll"));
  fireEvent.click(screen.getByText("library.bulk.favorite"));

  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  const body = bulkSpy.mock.calls[0][0] as BulkCollectionEntriesDto;
  const bodyFilters = body.filters!;

  expect(body.entryIds).toBeUndefined();
  expect(bodyFilters).toBeDefined();
  expect(bodyFilters).not.toHaveProperty("orderBy");
  expect(bodyFilters).not.toHaveProperty("limit");
  expect(bodyFilters).not.toHaveProperty("offset");
  expect(body.action).toEqual({
    type: BulkFavoriteActionDto.type.FAVORITE,
    isFavorite: true,
  });
});

it("asks for confirmation before removing the selection", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 2 });

  renderBar(client);
  fireEvent.click(screen.getByText("select-two"));

  await waitFor(() =>
    expect(screen.getByText("library.bulk.remove")).toBeInTheDocument(),
  );
  fireEvent.click(screen.getByText("library.bulk.remove"));

  expect(
    await screen.findByText("library.bulk.removeTitle"),
  ).toBeInTheDocument();
  expect(bulkSpy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByText("library.actions.removeConfirm"));

  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  expect(bulkSpy.mock.calls[0][0]).toEqual({
    entryIds: ["entry-1", "entry-2"],
    action: { type: BulkRemoveActionDto.type.REMOVE },
  });
});
