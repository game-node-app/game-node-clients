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
  CollectionEntriesPaginatedResponseDto,
  CollectionsEntriesService,
  GameRepositoryService,
  LibrariesService,
  LibrarySummaryResponseDto,
  LibraryViewsService,
  ProfileService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryMobileLayout } from "../../../../../../packages/ui/src/components/library/mobile/LibraryMobileLayout";
import { LIBRARY_SELECTING_BODY_CLASS } from "../../../../../../packages/ui/src/components/library/actions/useLibrarySelectionBodyClass";

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "owner-1" }),
);

vi.mock(
  "../../../../../../packages/ui/src/components/library/screen/LibraryContent",
  () => ({
    LibraryContent: () => <div data-slot="mock-library-content" />,
  }),
);

vi.mock(
  "../../../../../../packages/ui/src/components/library/mobile/LibraryMobileCollectionsTab",
  () => ({
    LibraryMobileCollectionsTab: () => (
      <div data-testid="mock-collections-tab" />
    ),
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
    { collectionId: "collection-1", count: 24, gameIds: [1, 2, 3] },
  ],
  platforms: [{ value: "6", count: 12 }],
};

const PAGE: CollectionEntriesPaginatedResponseDto = {
  data: [],
  pagination: { totalItems: 86, totalPages: 3, hasNextPage: true },
};

function renderLayout(query = "") {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: `/library/owner-1${query.length > 0 ? `?${query}` : ""}`,
    query: new URLSearchParams(query),
    back: vi.fn(),
    push,
  };

  return render(
    <UIProvider
      hooks={{
        useRouter: () => router,
        useOpenGameSearch: () => () => {},
      }}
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
              <LibraryMobileLayout />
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
  document.body.className = "";
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue(SUMMARY);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByLibraryIdV1",
  ).mockResolvedValue(PAGE);
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([]);
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: "owner-1",
    username: "Owner",
    libraryVisibility: "public",
    canViewLibrary: true,
  } as never);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "owner-1",
    collections: [
      { id: "collection-1", name: "Zerados em 2026", isPublic: true },
      { id: "collection-2", name: "Backlog curto", isPublic: true },
      { id: "collection-3", name: "Coop no sofá", isPublic: true },
    ],
  } as never);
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
});

afterEach(() => {
  cleanup();
  document.body.className = "";
  vi.restoreAllMocks();
});

it("renders the summary counts and the results line", async () => {
  renderLayout();

  expect(await screen.findByText("Todos")).toBeInTheDocument();
  expect(await screen.findByText("248")).toBeInTheDocument();
  expect(screen.getByText("Jogando")).toBeInTheDocument();
  expect(screen.getByText("37")).toBeInTheDocument();
  expect(screen.getByText("Concluído")).toBeInTheDocument();
  expect(screen.getByText("112")).toBeInTheDocument();
  expect(await screen.findByText("86 jogos · Recentes")).toBeInTheDocument();
  expect(screen.getByText("Jogos · 248")).toBeInTheDocument();
  expect(await screen.findByText("Coleções · 3")).toBeInTheDocument();
});

it("keeps the active chips and the results summary on one row", async () => {
  renderLayout("platformIds=6");

  const summary = await screen.findByText("86 jogos · Recentes");
  const row = summary.parentElement;

  expect(row).toHaveAttribute("data-slot", "library-mobile-active-filters");
  expect(row).toHaveClass("flex");
  expect(row).not.toHaveClass("flex-col");
  expect(row).toContainElement(screen.getByText("PC"));
  expect(row).toContainElement(screen.getByText("Selecionar"));
});

it("applies a status filter when a status chip is tapped", async () => {
  renderLayout();

  const chip = (await screen.findByText("Jogando")).closest("button");
  expect(chip).not.toBeNull();
  fireEvent.click(chip!);

  await waitFor(() =>
    expect(push).toHaveBeenCalledWith(
      "/library/owner-1?status=playing",
      expect.objectContaining({ replace: true, shallow: true }),
    ),
  );
  expect(chip).toHaveAttribute("aria-pressed", "true");
});

it("switches to the collections tab through the segment", async () => {
  renderLayout();

  fireEvent.click(await screen.findByRole("tab", { name: "Coleções · 3" }));

  await waitFor(() =>
    expect(push).toHaveBeenCalledWith(
      "/library/owner-1?tab=collections",
      expect.objectContaining({ replace: true, shallow: true }),
    ),
  );
  expect(await screen.findByTestId("mock-collections-tab")).toBeInTheDocument();
});

it("enters the selection mode from the results line and hides the tab bar", async () => {
  renderLayout();

  fireEvent.click(await screen.findByText("Selecionar"));

  await waitFor(() =>
    expect(document.body).toHaveClass(LIBRARY_SELECTING_BODY_CLASS),
  );
  expect(screen.getByText(/0 selecionado/)).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Adicionar" }),
  ).not.toBeInTheDocument();

  fireEvent.click(screen.getByLabelText("Sair da seleção"));
  await waitFor(() =>
    expect(document.body).not.toHaveClass(LIBRARY_SELECTING_BODY_CLASS),
  );
});
