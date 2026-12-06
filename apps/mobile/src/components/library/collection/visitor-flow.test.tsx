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
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CollectionEntriesPaginatedResponseDto,
  CollectionsEntriesService,
  CollectionsService,
  Game,
  GameRepositoryService,
  LibrariesService,
  LibrarySummaryResponseDto,
  LibraryView,
  LibraryViewsService,
  ProfileService,
} from "@repo/wrapper/server";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { setProjectContext } from "../../../../../../packages/ui/src/util/projectContext";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryDesktopLayout } from "../../../../../../packages/ui/src/components/library/desktop/LibraryDesktopLayout";

const auth = vi.hoisted(() => ({ userId: "viewer-1" as string | null }));

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => auth.userId }),
);

vi.mock("../../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => ({
      data: auth.userId ? { user: { id: auth.userId } } : null,
      isPending: false,
    }),
  },
}));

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

const ENTRY = {
  id: "entry-1",
  gameId: 1,
  game: { id: 1, name: "Elden Ring" } as Game,
  ownedPlatforms: [],
  collections: [],
  collectionsMap: [],
  isFavorite: true,
  status: "finished",
  visibility: "public",
  libraryUserId: "owner-1",
  finishedAt: null,
  startedAt: null,
  droppedAt: null,
  plannedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  rating: 5,
  playtimeSeconds: 3600,
} as unknown as CollectionEntryListItemDto;

const GAMES = [{ id: 1, name: "Elden Ring" }] as Game[];

const SUMMARY: LibrarySummaryResponseDto = {
  total: 312,
  favorites: 26,
  inCommon: 48,
  statuses: [
    { value: "playing", count: 12 },
    { value: "finished", count: 174 },
  ],
  collections: [
    { collectionId: "collection-1", count: 24, gameIds: [1, 2, 3] },
  ],
};

const PAGE: CollectionEntriesPaginatedResponseDto = {
  data: [ENTRY],
  pagination: { totalItems: 48, totalPages: 2, hasNextPage: false },
};

const COLLECTION = {
  id: "collection-1",
  name: "Zerados em 2026",
  description:
    "Tudo que eu zerei este ano, na ordem em que terminei. Os jogos de 100% ficam no topo.",
  isPublic: true,
  libraryUserId: "owner-1",
  defaultEntryStatus: null,
  entriesMap: [],
  isFeatured: false,
  isFinished: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: new Date(
    Date.now() - 2 * 24 * 60 * 60 * 1000 - 60_000,
  ).toISOString(),
};

function createWrapper(query = "", pathname = "/library/owner-1") {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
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
  setProjectContext({
    client: "web",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });
  push.mockClear();
  auth.userId = "viewer-1";
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue(SUMMARY);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByLibraryIdV1",
  ).mockResolvedValue(PAGE);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByCollectionIdV1",
  ).mockResolvedValue(PAGE);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntriesByGameIdsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    CollectionsService,
    "collectionsControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue(COLLECTION as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue(GAMES);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "owner-1",
    collections: [
      { id: "collection-1", name: "Zerados em 2026", isPublic: true },
    ],
  } as never);
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([] as LibraryView[]);
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: "owner-1",
    username: "Ana",
    libraryVisibility: "public",
    canViewLibrary: true,
  } as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetResourceV1",
  ).mockResolvedValue([] as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("visitor library", () => {
  it("shows the visitor header, the common chip and no edit affordances", async () => {
    render(
      <LibraryProvider ownerId="owner-1">
        <LibraryDesktopLayout />
      </LibraryProvider>,
      { wrapper: createWrapper() },
    );

    expect(
      await screen.findByRole("heading", { name: "Biblioteca de Ana" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("312 jogos · 48 em comum com você"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Compartilhar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seguir" })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Buscar na biblioteca de Ana"),
    ).toBeInTheDocument();

    // Visitors never get the owner's editing/selection controls.
    expect(screen.queryByRole("button", { name: "Selecionar" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Concluir seleção" }),
    ).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();

    const commonToggle = screen.getByRole("button", {
      name: "Em comum com você",
    });
    fireEvent.click(commonToggle);

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        "/library/owner-1?inCommon=1",
        expect.objectContaining({
          replace: true,
          shallow: true,
          scroll: false,
        }),
      ),
    );

    expect(
      await screen.findByText("jogos que vocês dois têm"),
    ).toBeInTheDocument();
    expect(screen.getByText("Em comum:")).toBeInTheDocument();
    expect(screen.getByText("48 de 312")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Salvar visão" })).toBeNull();
  });

  it("shows the collection header without any owner action", async () => {
    render(
      <LibraryProvider ownerId="owner-1" collectionId="collection-1">
        <LibraryDesktopLayout />
      </LibraryProvider>,
      {
        wrapper: createWrapper("", "/library/owner-1/collection/collection-1"),
      },
    );

    expect(
      await screen.findByRole("heading", { name: "Zerados em 2026" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "24 jogos · Pública · ordem personalizada · atualizada há 2 dias",
      ),
    ).toBeInTheDocument();

    expect(screen.queryByRole("button", { name: "Editar coleção" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Adicionar jogos" }),
    ).toBeNull();
    expect(screen.queryByLabelText("Mais ações da coleção")).toBeNull();
    expect(screen.queryByRole("button", { name: "Nova coleção" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Selecionar" })).toBeNull();
  });
});
