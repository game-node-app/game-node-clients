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
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CollectionsEntriesService,
  GameRepositoryService,
  LibrariesService,
  LibrarySummaryResponseDto,
  LibraryView,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryMobileCollectionsTab } from "../../../../../../packages/ui/src/components/library/mobile/LibraryMobileCollectionsTab";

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
  collections: [
    { collectionId: "collection-1", count: 24, gameIds: [1, 2, 3] },
    { collectionId: "collection-2", count: 9, gameIds: [4] },
  ],
};

const VIEWS: LibraryView[] = [
  {
    id: "view-1",
    name: "PC · 10 h ou mais",
    query: "platformIds=6",
    showInSidebar: true,
    isDefault: false,
    position: 0,
  } as LibraryView,
];

function renderTab(query = "tab=collections") {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: `/library/owner-1?${query}`,
    query: new URLSearchParams(query),
    back: vi.fn(),
    push,
  };

  return render(
    <UIProvider
      hooks={{ useRouter: () => router }}
      presenters={{
        Link: ({ href, children, ...rest }) => (
          <a href={href} {...rest}>
            {children}
          </a>
        ),
      }}
    >
      <QueryClientProvider client={client}>
        <I18nProvider language="pt-BR">
          <MantineProvider
            theme={DEFAULT_MANTINE_THEME}
            forceColorScheme="dark"
          >
            <LibraryProvider ownerId="owner-1">
              <LibraryMobileCollectionsTab />
            </LibraryProvider>
          </MantineProvider>
        </I18nProvider>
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
  ).mockResolvedValue(SUMMARY);
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue(VIEWS);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "owner-1",
    collections: [
      {
        id: "collection-1",
        name: "Zerados em 2026",
        isPublic: true,
        libraryUserId: "owner-1",
      },
      {
        id: "collection-2",
        name: "Backlog curto",
        isPublic: false,
        libraryUserId: "owner-1",
      },
    ],
  } as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([
    { id: 1, name: "Elden Ring" },
    { id: 2, name: "Hades" },
    { id: 3, name: "Cyberpunk 2077" },
    { id: 4, name: "Sekiro" },
  ] as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("shows the saved view count and the collection mosaics", async () => {
  renderTab();

  expect(await screen.findByText("248 jogos")).toBeInTheDocument();
  expect(await screen.findByText("Zerados em 2026")).toBeInTheDocument();
  expect(screen.getByText("24 jogos · Pública")).toBeInTheDocument();
  expect(screen.getByText("Backlog curto")).toBeInTheDocument();
  expect(screen.getByText("9 jogos · Privada")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Zerados em 2026/ })).toHaveAttribute(
    "href",
    "/library/owner-1/collection/collection-1",
  );
});

it("applies a saved view and leaves the collections tab", async () => {
  renderTab();

  fireEvent.click(await screen.findByText("PC · 10 h ou mais"));

  await waitFor(() => expect(push).toHaveBeenCalled());
  const [url] = push.mock.calls.at(-1)!;
  expect(url).toContain("platformIds=6");
  expect(url).toContain("view=view-1");
  expect(url).not.toContain("tab=collections");
});

it("opens the saved views management from Editar", async () => {
  renderTab();

  fireEvent.click(await screen.findByText("Editar"));

  expect(await screen.findByText("Gerenciar visões")).toBeInTheDocument();
});
