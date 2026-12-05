// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MantineProvider } from "@mantine/core";
import {
  BulkFavoriteActionDto,
  BulkStatusActionDto,
  CollectionEntryListItemDto,
  CollectionsEntriesService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { LibraryEntryActionsMenu } from "../../../../../../packages/ui/src/components/library/actions/LibraryEntryActionsMenu";
import { useLibraryEntryShortcuts } from "../../../../../../packages/ui/src/components/library/actions/useLibraryEntryShortcuts";
import type { LibraryItem } from "../../../../../../packages/ui/src/components/library/hooks/useLibraryItems";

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

const ENTRY = {
  id: "entry-1",
  gameId: 1029,
  libraryUserId: "viewer-1",
  status: CollectionEntryListItemDto.status.PLANNED,
  visibility: CollectionEntryListItemDto.visibility.PUBLIC,
  isFavorite: false,
  rating: null,
  playtimeSeconds: 0,
  ownedPlatforms: [],
  collections: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  finishedAt: null,
  startedAt: null,
  droppedAt: null,
  plannedAt: null,
  game: { id: 1029, name: "Hades" },
} as unknown as CollectionEntryListItemDto;

const ITEM: LibraryItem = { entry: ENTRY, game: undefined };

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

function keydown(element: HTMLElement, key: string) {
  const event = {
    key,
    target: element,
    currentTarget: element,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    defaultPrevented: false,
    preventDefault: vi.fn(),
  };
  return event as unknown as React.KeyboardEvent<HTMLElement>;
}

function renderShortcuts(client: QueryClient, item: LibraryItem = ITEM) {
  return renderHook(() => useLibraryEntryShortcuts(item), {
    wrapper: wrapperFor(client),
  });
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("toggles the favorite from F with the cover focused", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  const { result } = renderShortcuts(client);
  const cover = document.createElement("div");

  act(() => result.current.onKeyDown(keydown(cover, "f")));

  await waitFor(() =>
    expect(bulkSpy).toHaveBeenCalledWith({
      entryIds: ["entry-1"],
      action: {
        type: BulkFavoriteActionDto.type.FAVORITE,
        isFavorite: true,
      },
    }),
  );
});

it("changes the status with 1–5 and invalidates the library root", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });
  client.setQueryData(["library"], 1);

  const { result } = renderShortcuts(client);
  const cover = document.createElement("div");

  act(() => result.current.onKeyDown(keydown(cover, "2")));

  await waitFor(() =>
    expect(bulkSpy).toHaveBeenCalledWith({
      entryIds: ["entry-1"],
      action: {
        type: BulkStatusActionDto.type.STATUS,
        status: BulkStatusActionDto.status.FINISHED,
      },
    }),
  );
  await waitFor(() =>
    expect(client.getQueryState(["library"])?.isInvalidated).toBe(true),
  );
});

it("ignores shortcuts while typing or for a visitor", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  const { result, rerender } = renderShortcuts(client);
  const input = document.createElement("input");
  input.type = "text";

  act(() => result.current.onKeyDown(keydown(input, "f")));
  expect(bulkSpy).not.toHaveBeenCalled();

  rerender();

  const { result: visitorResult } = renderShortcuts(client, {
    entry: { ...ENTRY, libraryUserId: "someone-else" },
    game: undefined,
  });
  const cover = document.createElement("div");
  act(() => visitorResult.current.onKeyDown(keydown(cover, "f")));
  expect(bulkSpy).not.toHaveBeenCalled();
});

it("opens the cover menu items from a custom trigger", async () => {
  const client = createClient();
  const router = {
    pathname: "/library/viewer-1",
    asPath: "/library/viewer-1",
    query: new URLSearchParams(),
    back: vi.fn(),
    push: vi.fn(async () => {}),
  };

  const { findByText, getByText } = render(
    <UIProvider hooks={{ useRouter: () => router }}>
      <QueryClientProvider client={client}>
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <LibraryEntryActionsMenu entry={ENTRY}>
            <button type="button">open menu</button>
          </LibraryEntryActionsMenu>
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );

  fireEvent.click(getByText("open menu"));

  expect(await findByText("library.actions.changeStatus")).toBeInTheDocument();
  expect(getByText("library.actions.addToCollection")).toBeInTheDocument();
  expect(getByText("library.actions.editEntry")).toBeInTheDocument();
  expect(getByText("library.actions.remove")).toBeInTheDocument();
});
