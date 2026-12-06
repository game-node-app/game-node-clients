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
  LibrariesService,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryMobileSortSheet } from "../../../../../../packages/ui/src/components/library/mobile/LibraryMobileSortSheet";

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "owner-1" }),
);

const push = vi.fn(
  async (
    _url: string,
    _options?: { replace?: boolean; shallow?: boolean; scroll?: boolean },
  ) => {},
);

function renderSheet(query = "") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: `/library/owner-1${query.length > 0 ? `?${query}` : ""}`,
    query: new URLSearchParams(query),
    back: vi.fn(),
    push,
  };

  return render(
    <UIProvider hooks={{ useRouter: () => router }}>
      <QueryClientProvider client={client}>
        <I18nProvider language="pt-BR">
          <MantineProvider
            theme={DEFAULT_MANTINE_THEME}
            forceColorScheme="dark"
          >
            <LibraryProvider ownerId="owner-1">
              <LibraryMobileSortSheet opened onClose={() => {}} />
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
  window.localStorage.clear();
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 248 });
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({ userId: "owner-1", collections: [] } as never);
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

it("writes the sort key and direction to the URL", async () => {
  renderSheet();

  fireEvent.click(await screen.findByText("Tempo de jogo"));

  await waitFor(() =>
    expect(push).toHaveBeenLastCalledWith(
      "/library/owner-1?sort=playtime",
      expect.objectContaining({ replace: true, shallow: true }),
    ),
  );

  fireEvent.click(screen.getByText("Menos jogados"));

  await waitFor(() =>
    expect(push).toHaveBeenLastCalledWith(
      "/library/owner-1?sort=playtime&dir=asc",
      expect.objectContaining({ replace: true }),
    ),
  );
});

it("uses the short M3 labels for the sort options", async () => {
  renderSheet();

  expect(await screen.findByText("Lançamento")).toBeInTheDocument();
  expect(screen.getByText("Adicionado recentemente")).toBeInTheDocument();
  expect(screen.getByText("Última atividade")).toBeInTheDocument();
  expect(screen.getByText("Título (A–Z)")).toBeInTheDocument();
  expect(screen.getByText("Sua nota")).toBeInTheDocument();
  expect(screen.getByText("Tempo de jogo")).toBeInTheDocument();
  expect(screen.queryByText("Data de lançamento")).toBeNull();
});

it("switches the layout and the grid columns", async () => {
  renderSheet();

  fireEvent.click(await screen.findByText("Lista"));

  await waitFor(() =>
    expect(push).toHaveBeenLastCalledWith(
      "/library/owner-1?layout=table",
      expect.objectContaining({ replace: true }),
    ),
  );

  fireEvent.click(screen.getByRole("button", { name: "2" }));

  await waitFor(() => {
    const stored = window.localStorage.getItem("gn-library-display-prefs:grid");
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored!)).toMatchObject({ mobileColumns: 2 });
  });
});

it("selects a grouping from the group picker", async () => {
  renderSheet();

  fireEvent.click(await screen.findByRole("button", { name: /Agrupar por/ }));
  fireEvent.click(await screen.findByText("Status"));

  await waitFor(() =>
    expect(push).toHaveBeenLastCalledWith(
      "/library/owner-1?group=status",
      expect.objectContaining({ replace: true }),
    ),
  );
});
