// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HotkeyManager } from "@tanstack/react-hotkeys";
import {
  CollectionEntriesPaginatedResponseDto,
  CollectionsEntriesService,
  GameRepositoryService,
  LibrariesService,
  LibrarySummaryResponseDto,
  LibraryView,
  LibraryViewsService,
  ProfileService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import {
  LibraryProvider,
  useLibrary,
} from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibrarySidebar } from "../../../../../../packages/ui/src/components/library/desktop/LibrarySidebar";
import { LibraryToolbar } from "../../../../../../packages/ui/src/components/library/desktop/LibraryToolbar";
import { LibraryActiveFilters } from "../../../../../../packages/ui/src/components/library/desktop/LibraryActiveFilters";
import { LibraryDesktopLayout } from "../../../../../../packages/ui/src/components/library/desktop/LibraryDesktopLayout";
import {
  createLibraryQuery,
  toLibraryEntriesRequest,
} from "../../../../../../packages/ui/src/components/library/state/libraryQuery";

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

const push = vi.fn(
  async (
    _url: string,
    _options?: { replace?: boolean; shallow?: boolean; scroll?: boolean },
  ) => {},
);

const SUMMARY: LibrarySummaryResponseDto = {
  total: 248,
  favorites: 18,
  statuses: [
    { value: "playing", count: 37 },
    { value: "finished", count: 112 },
    { value: "planned", count: 64 },
    { value: "dropped", count: 21 },
    { value: "ongoing", count: 14 },
  ],
  collections: [
    { collectionId: "collection-1", count: 24, gameIds: [] },
    { collectionId: "collection-2", count: 9, gameIds: [] },
    { collectionId: "collection-3", count: 6, gameIds: [] },
    { collectionId: "collection-4", count: 15, gameIds: [] },
  ],
  totalPlaytime: 4_334_400,
};

const EMPTY_PAGE: CollectionEntriesPaginatedResponseDto = {
  data: [],
  pagination: { totalItems: 0, totalPages: 0, hasNextPage: false },
};

const VIEWS: LibraryView[] = [
  {
    id: "view-1",
    name: "PC · 10 h ou mais",
    query: "platformIds=6&playtimeMinSeconds=36000",
    showInSidebar: true,
    isDefault: false,
    position: 0,
  } as LibraryView,
  {
    id: "view-2",
    name: "Para o Steam Deck",
    query: "platformIds=6&playtimeMaxSeconds=36000",
    showInSidebar: true,
    isDefault: false,
    position: 1,
  } as LibraryView,
];

function createWrapper(query = "", pathname = "/library/owner-1") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = {
    pathname,
    asPath: `${pathname}${query.length > 0 ? `?${query}` : ""}`,
    query: new URLSearchParams(query),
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

beforeEach(() => {
  setupDom();
  push.mockClear();
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue(SUMMARY);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "owner-1",
    collections: [
      { id: "collection-1", name: "Zerados em 2026", isPublic: true },
      { id: "collection-2", name: "Backlog curto", isPublic: true },
      { id: "collection-3", name: "Coop no sofá", isPublic: true },
      { id: "collection-4", name: "Metroidvanias", isPublic: true },
      { id: "collection-5", name: "Soulslike", isPublic: true },
    ],
  } as never);
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue(VIEWS);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByLibraryIdV1",
  ).mockResolvedValue(EMPTY_PAGE);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetResourceV1",
  ).mockImplementation((async (resource: string) => {
    if (resource === "platforms") {
      return [{ id: 6, name: "PC (Microsoft Windows)", abbreviation: "PC" }];
    }
    if (resource === "genres") {
      return [{ id: 12, name: "RPG" }];
    }
    return [];
  }) as never);
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: "owner-1",
    username: "Ana",
    libraryVisibility: "public",
    canViewLibrary: true,
  } as never);
});

afterEach(() => {
  cleanup();
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  vi.restoreAllMocks();
  HotkeyManager.resetInstance();
});

describe("LibrarySidebar", () => {
  it("renders the summary counts, collections and saved views", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibrarySidebar />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    const sidebar = await screen.findByRole("complementary", {
      name: "Biblioteca",
    });

    const playing = within(sidebar).getByRole("button", { name: /Jogando/ });
    await waitFor(() => expect(playing).toHaveTextContent("37"));
    expect(playing).toHaveTextContent("Jogando");

    expect(
      within(sidebar).getByRole("button", { name: /Favoritos/ }),
    ).toHaveTextContent("18");
    expect(
      within(sidebar).getByRole("button", { name: /Todos os jogos/ }),
    ).toHaveTextContent("248");

    expect(
      await within(sidebar).findByText("Zerados em 2026"),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText("Ver todas as 5 coleções"),
    ).toBeInTheDocument();
    expect(
      await within(sidebar).findByText("PC · 10 h ou mais"),
    ).toBeInTheDocument();
    expect(within(sidebar).getByText("Visões salvas")).toBeInTheDocument();
  });

  it("tints each status icon with its status token", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibrarySidebar />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    const sidebar = await screen.findByRole("complementary", {
      name: "Biblioteca",
    });
    const statuses = [
      ["Jogando", "text-brand"],
      ["Concluído", "text-status-success-text"],
      ["Planejado", "text-dimmed-2"],
      ["Abandonado", "text-status-danger-text"],
      ["Em andamento", "text-status-warning-text"],
    ] as const;

    for (const [label, token] of statuses) {
      const button = within(sidebar).getByRole("button", {
        name: new RegExp(label),
      });
      expect(button.querySelector("svg")?.parentElement?.className).toContain(
        token,
      );
    }
  });
});

describe("LibraryToolbar sorting", () => {
  it("shows the playtime short label for a desc playtime order", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryToolbar />
      </LibraryProvider>,
      { wrapper: createWrapper("sort=playtime") },
    );

    expect(
      await screen.findByRole("button", { name: "Mais jogados" }),
    ).toBeInTheDocument();

    const request = toLibraryEntriesRequest({
      ...createLibraryQuery(),
      sort: "playtime",
      dir: "desc",
    });
    expect(request.orderBy).toEqual({ playtime: "DESC" });
  });

  it("writes the playtime sort to the URL when the menu item is chosen", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryToolbar />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    fireEvent.click(screen.getByRole("button", { name: "Recentes" }));
    fireEvent.click(await screen.findByText("Tempo de jogo"));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        "/library/owner-1?sort=playtime",
        expect.objectContaining({
          replace: true,
          shallow: true,
          scroll: false,
        }),
      ),
    );
  });
});

describe("LibraryToolbar search shortcut", () => {
  it("focuses the search input with / from the page", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryToolbar />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    const search = await screen.findByPlaceholderText("Buscar na biblioteca");
    expect(search).not.toHaveFocus();

    fireEvent.keyDown(document.body, { key: "/", code: "Slash" });

    expect(search).toHaveFocus();
  });

  it("leaves / alone while another text field is focused", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryToolbar />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    const search = await screen.findByPlaceholderText("Buscar na biblioteca");
    const otherInput = document.createElement("input");
    otherInput.type = "text";
    document.body.append(otherInput);

    try {
      otherInput.focus();
      fireEvent.keyDown(otherInput, { key: "/", code: "Slash" });

      expect(otherInput).toHaveFocus();
      expect(search).not.toHaveFocus();
    } finally {
      otherInput.remove();
    }
  });
});

describe("LibraryActiveFilters", () => {
  it("shows the rating value with one decimal", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryActiveFilters />
      </LibraryProvider>,
      { wrapper: createWrapper("minRating=4") },
    );

    expect(await screen.findByText("4,0 ou mais")).toBeInTheDocument();
  });

  it("removes only the chip's filter group from the URL", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryActiveFilters />
      </LibraryProvider>,
      { wrapper: createWrapper("status=playing&platformIds=6") },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Remover filtro: Status:" }),
    );

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        "/library/owner-1?platformIds=6",
        expect.objectContaining({
          replace: true,
          shallow: true,
          scroll: false,
        }),
      ),
    );
  });
});

const PANEL_ENTRY = {
  id: "entry-1",
  gameId: 1029,
  game: { id: 1029, name: "Elden Ring" },
  collections: [],
  ownedPlatforms: [],
  isFavorite: false,
  status: "playing",
  visibility: "public",
  libraryUserId: "owner-1",
  startedAt: null,
  finishedAt: null,
  createdAt: "2026-01-05T12:00:00.000Z",
  updatedAt: "2026-01-05T12:00:00.000Z",
} as never;

function PanelLayoutHost() {
  const { openPanel, closePanel } = useLibrary();

  React.useEffect(() => {
    openPanel(PANEL_ENTRY);
  }, [openPanel]);

  return (
    <>
      <button type="button" onClick={closePanel}>
        Fechar painel
      </button>
      <LibraryDesktopLayout />
    </>
  );
}

describe("LibraryDesktopLayout", () => {
  it("mounts the rail, header, toolbar and grid without runtime errors", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryDesktopLayout />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    expect(
      await screen.findByRole("heading", { name: "Todos os jogos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Buscar na biblioteca"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Importar jogos/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("complementary", { name: "Biblioteca" }),
    ).toBeInTheDocument();
  });

  it("auto-collapses the rail while the game panel is open and offers the toggle", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <PanelLayoutHost />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    await screen.findByRole("heading", { name: "Todos os jogos" });
    await waitFor(() =>
      expect(
        screen.queryByRole("complementary", { name: "Biblioteca" }),
      ).toBeNull(),
    );

    const toggle = screen.getByRole("button", {
      name: "Mostrar barra lateral",
    });
    fireEvent.click(toggle);
    expect(
      await screen.findByRole("complementary", { name: "Biblioteca" }),
    ).toBeInTheDocument();
  });

  it("restores the sidebar state when the game panel closes", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <PanelLayoutHost />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("complementary", { name: "Biblioteca" }),
      ).toBeNull(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Fechar painel" }));
    expect(
      await screen.findByRole("complementary", { name: "Biblioteca" }),
    ).toBeInTheDocument();
  });

  it("keeps the sidebar collapsed as an overlay when container width is below 1024 px and docks inline when wider", async () => {
    let observerCallback:
      | ((entries: Array<{ contentRect: { width: number } }>) => void)
      | null = null;
    const originalResizeObserver = globalThis.ResizeObserver;

    class MockResizeObserver {
      constructor(
        callback: (entries: Array<{ contentRect: { width: number } }>) => void,
      ) {
        observerCallback = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }

    globalThis.ResizeObserver =
      MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      render(
        <LibraryProvider ownerId="owner-1">
          <LibraryDesktopLayout />
        </LibraryProvider>,
        { wrapper: createWrapper() },
      );

      await screen.findByRole("heading", { name: "Todos os jogos" });

      act(() => {
        observerCallback?.([{ contentRect: { width: 936 } }]);
      });

      await waitFor(() =>
        expect(
          screen.queryByRole("complementary", { name: "Biblioteca" }),
        ).toBeNull(),
      );

      fireEvent.click(
        screen.getByRole("button", { name: "Mostrar barra lateral" }),
      );
      const overlaySidebar = await screen.findByRole("complementary", {
        name: "Biblioteca",
      });
      expect(overlaySidebar).toHaveAttribute("data-variant", "overlay");
      expect(overlaySidebar.className).toContain("bg-nav-surface");

      act(() => {
        observerCallback?.([{ contentRect: { width: 1112 } }]);
      });

      await waitFor(() => {
        const inlineSidebar = screen.getByRole("complementary", {
          name: "Biblioteca",
        });
        expect(inlineSidebar).toHaveAttribute("data-variant", "inline");
        expect(inlineSidebar.className).toContain("sticky");
        expect(inlineSidebar.className).toContain("bg-transparent");
      });
    } finally {
      globalThis.ResizeObserver = originalResizeObserver;
    }
  });
});
