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
import { HotkeyManager } from "@tanstack/react-hotkeys";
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
import { LIBRARY_ENTRY_SHORTCUT_EVENT } from "../../../../../../packages/ui/src/components/library/actions/LibraryEntryShortcutHost";
import { useLibraryEntryMenuShortcuts } from "../../../../../../packages/ui/src/components/library/actions/useLibraryEntryMenuShortcuts";
import type { LibraryEntryActions } from "../../../../../../packages/ui/src/components/library/actions/useLibraryEntryActions";
import { useLibraryEntryShortcuts } from "../../../../../../packages/ui/src/components/library/actions/useLibraryEntryShortcuts";
import { LibraryTableRowShell } from "../../../../../../packages/ui/src/components/library/primitives/LibraryTableRowShell";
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

interface KeydownInit {
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
  repeat?: boolean;
}

function keydown(element: HTMLElement, key: string, init: KeydownInit = {}) {
  const nativeEvent = new KeyboardEvent("keydown", {
    key,
    code: init.code ?? "",
    ctrlKey: init.ctrlKey ?? false,
    metaKey: init.metaKey ?? false,
    altKey: init.altKey ?? false,
    shiftKey: init.shiftKey ?? false,
    isComposing: init.isComposing ?? false,
    repeat: init.repeat ?? false,
    bubbles: true,
    cancelable: true,
  });
  return {
    key,
    target: element,
    currentTarget: element,
    nativeEvent,
    ctrlKey: nativeEvent.ctrlKey,
    metaKey: nativeEvent.metaKey,
    altKey: nativeEvent.altKey,
    shiftKey: nativeEvent.shiftKey,
    get defaultPrevented() {
      return nativeEvent.defaultPrevented;
    },
    preventDefault: () => nativeEvent.preventDefault(),
  } as unknown as React.KeyboardEvent<HTMLElement>;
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
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  vi.restoreAllMocks();
  HotkeyManager.resetInstance();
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

function createMenuActions() {
  return {
    openCollectionPicker: vi.fn(),
    openEdit: vi.fn(),
    toggleFavorite: vi.fn(),
    setStatus: vi.fn(),
  } as unknown as LibraryEntryActions;
}

it("runs the hints of an open cover menu from the document", () => {
  const actions = createMenuActions();
  const closeMenu = vi.fn();

  renderHook(() =>
    useLibraryEntryMenuShortcuts({ actions, enabled: true, closeMenu }),
  );

  fireEvent.keyDown(document, { key: "f" });
  fireEvent.keyDown(document, { key: "e" });
  fireEvent.keyDown(document, { key: "c" });
  fireEvent.keyDown(document, { key: "2" });

  expect(actions.toggleFavorite).toHaveBeenCalledTimes(1);
  expect(actions.openEdit).toHaveBeenCalledTimes(1);
  expect(actions.openCollectionPicker).toHaveBeenCalledTimes(1);
  expect(actions.setStatus).toHaveBeenCalledWith("finished");
  expect(closeMenu).toHaveBeenCalledTimes(4);
});

it("does not hijack keys while a closed menu is mounted or a field is focused", () => {
  const actions = createMenuActions();
  const closeMenu = vi.fn();

  const { rerender } = renderHook(
    ({ enabled }: { enabled: boolean }) =>
      useLibraryEntryMenuShortcuts({ actions, enabled, closeMenu }),
    { initialProps: { enabled: false } },
  );

  expect(HotkeyManager.getInstance().getRegistrationCount()).toBe(0);

  fireEvent.keyDown(document, { key: "f" });
  expect(actions.toggleFavorite).not.toHaveBeenCalled();

  rerender({ enabled: true });
  const input = document.createElement("input");
  input.type = "text";
  document.body.append(input);
  input.focus();
  expect(document.activeElement).toBe(input);

  fireEvent.keyDown(input, { key: "f" });
  expect(actions.toggleFavorite).not.toHaveBeenCalled();

  input.remove();

  fireEvent.keyDown(document, { key: "f", ctrlKey: true });
  expect(actions.toggleFavorite).not.toHaveBeenCalled();
});

it("matches open menu hints by physical code for non-Latin layouts", () => {
  const actions = createMenuActions();
  const closeMenu = vi.fn();

  renderHook(() =>
    useLibraryEntryMenuShortcuts({ actions, enabled: true, closeMenu }),
  );

  fireEvent.keyDown(document, { key: "а", code: "KeyF" });
  fireEvent.keyDown(document, { key: "с", code: "KeyC" });

  expect(actions.toggleFavorite).toHaveBeenCalledTimes(1);
  expect(actions.openCollectionPicker).toHaveBeenCalledTimes(1);
  expect(closeMenu).toHaveBeenCalledTimes(2);
});

it("ignores repeated keydown events while the cover menu is open", () => {
  const actions = createMenuActions();
  const closeMenu = vi.fn();

  renderHook(() =>
    useLibraryEntryMenuShortcuts({ actions, enabled: true, closeMenu }),
  );

  fireEvent.keyDown(document, { key: "f", code: "KeyF" });
  fireEvent.keyDown(document, { key: "f", code: "KeyF", repeat: true });

  expect(actions.toggleFavorite).toHaveBeenCalledTimes(1);
});

it("keeps only the status hints on the hover status dropdown", () => {
  const actions = createMenuActions();
  const closeMenu = vi.fn();

  renderHook(() =>
    useLibraryEntryMenuShortcuts({
      actions,
      enabled: true,
      closeMenu,
      shortcuts: ["status"],
    }),
  );

  fireEvent.keyDown(document, { key: "f" });
  fireEvent.keyDown(document, { key: "3" });

  expect(actions.toggleFavorite).not.toHaveBeenCalled();
  expect(actions.setStatus).toHaveBeenCalledWith("planned");
});

function ShortcutProbe() {
  const { onKeyDown } = useLibraryEntryShortcuts(ITEM);

  return (
    <div data-testid="cover" onKeyDown={onKeyDown}>
      <button type="button">More actions</button>
    </div>
  );
}

it("runs shortcuts from a control inside the cover", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  const { getByText } = render(<ShortcutProbe />, {
    wrapper: wrapperFor(client),
  });

  fireEvent.keyDown(getByText("More actions"), { key: "f" });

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

it("matches cover shortcuts by physical code for non-Latin layouts", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });
  const shortcutListener = vi.fn();
  window.addEventListener(LIBRARY_ENTRY_SHORTCUT_EVENT, shortcutListener);

  try {
    const { getByTestId } = render(<ShortcutProbe />, {
      wrapper: wrapperFor(client),
    });
    const cover = getByTestId("cover");

    fireEvent.keyDown(cover, { key: "а", code: "KeyF" });
    await waitFor(() =>
      expect(bulkSpy).toHaveBeenCalledWith({
        entryIds: ["entry-1"],
        action: {
          type: BulkFavoriteActionDto.type.FAVORITE,
          isFavorite: true,
        },
      }),
    );

    fireEvent.keyDown(cover, { key: "с", code: "KeyC" });
    await waitFor(() => expect(shortcutListener).toHaveBeenCalledTimes(1));
    const detail = (
      shortcutListener.mock.calls[0][0] as CustomEvent<{
        action: string;
      }>
    ).detail;
    expect(detail.action).toBe("collection");
  } finally {
    window.removeEventListener(LIBRARY_ENTRY_SHORTCUT_EVENT, shortcutListener);
  }
});

it("ignores cover shortcuts while an IME is composing", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  const { getByTestId } = render(<ShortcutProbe />, {
    wrapper: wrapperFor(client),
  });

  fireEvent(
    getByTestId("cover"),
    new KeyboardEvent("keydown", {
      key: "f",
      code: "KeyF",
      isComposing: true,
      bubbles: true,
      cancelable: true,
    }),
  );
  await act(async () => {
    await Promise.resolve();
  });

  expect(bulkSpy).not.toHaveBeenCalled();
});

it("ignores repeated keydown events on a focused cover", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  const { getByTestId } = render(<ShortcutProbe />, {
    wrapper: wrapperFor(client),
  });
  const cover = getByTestId("cover");

  fireEvent.keyDown(cover, { key: "f", code: "KeyF" });
  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));

  fireEvent.keyDown(cover, { key: "f", code: "KeyF", repeat: true });
  await act(async () => {
    await Promise.resolve();
  });

  expect(bulkSpy).toHaveBeenCalledTimes(1);
});

it("forwards row shortcuts from a nested control without stealing Enter", () => {
  const onKeyDown = vi.fn();
  const onOpen = vi.fn();

  const { getByRole } = render(
    <LibraryTableRowShell onOpen={onOpen} onKeyDown={onKeyDown} ariaLabel="Row">
      <button type="button">More actions</button>
    </LibraryTableRowShell>,
  );

  fireEvent.keyDown(getByRole("button", { name: "More actions" }), {
    key: "f",
  });
  expect(onKeyDown).toHaveBeenCalledTimes(1);
  expect(onOpen).not.toHaveBeenCalled();

  fireEvent.keyDown(getByRole("button", { name: "More actions" }), {
    key: "Enter",
  });
  expect(onOpen).not.toHaveBeenCalled();

  fireEvent.keyDown(getByRole("button", { name: "Row" }), { key: "Enter" });
  expect(onOpen).toHaveBeenCalledTimes(1);
});

function renderCoverMenu(client: QueryClient) {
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
          <LibraryEntryActionsMenu entry={ENTRY}>
            <button type="button">open menu</button>
          </LibraryEntryActionsMenu>
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
}

it("opens the cover menu items from a custom trigger", async () => {
  const client = createClient();

  const { findByText, getByText } = renderCoverMenu(client);

  fireEvent.click(getByText("open menu"));

  expect(await findByText("library.actions.changeStatus")).toBeInTheDocument();
  expect(getByText("library.actions.addToCollection")).toBeInTheDocument();
  expect(getByText("library.actions.quickEdit")).toBeInTheDocument();
  expect(getByText("library.actions.remove")).toBeInTheDocument();
});

it("runs the shortcut hints while the cover menu is open", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 1 });

  const { findByText, getByText, queryByText } = renderCoverMenu(client);

  fireEvent.click(getByText("open menu"));
  await findByText("library.actions.addToCollection");

  fireEvent.keyDown(document, { key: "f" });

  await waitFor(() =>
    expect(bulkSpy).toHaveBeenCalledWith({
      entryIds: ["entry-1"],
      action: {
        type: BulkFavoriteActionDto.type.FAVORITE,
        isFavorite: true,
      },
    }),
  );
  await waitFor(() =>
    expect(queryByText("library.actions.addToCollection")).toBeNull(),
  );
});
