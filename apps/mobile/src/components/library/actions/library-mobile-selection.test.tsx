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
  CollectionsEntriesService,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import {
  LibraryProvider,
  useLibrary,
} from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibrarySelectionHeader } from "../../../../../../packages/ui/src/components/library/actions/LibrarySelectionHeader";
import { LibraryMobileSelectionBar } from "../../../../../../packages/ui/src/components/library/actions/LibraryMobileSelectionBar";
import { LIBRARY_SELECTING_BODY_CLASS } from "../../../../../../packages/ui/src/components/library/actions/useLibrarySelectionBodyClass";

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

function MobileSelectionHarness() {
  const { setSelectionMode, toggleSelectedEntry } = useLibrary();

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
      <LibrarySelectionHeader matchingTotal={248} />
      <LibraryMobileSelectionBar matchingTotal={248} />
    </>
  );
}

function renderSelection(client: QueryClient) {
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
          <LibraryProvider ownerId="viewer-1">
            <MobileSelectionHarness />
          </LibraryProvider>
        </MantineProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
}

beforeEach(() => {
  setupDom();
  document.body.className = "";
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
  document.body.className = "";
  vi.restoreAllMocks();
});

it("shows the count and select all, hides the tab bar and exits the selection", async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  renderSelection(client);
  fireEvent.click(screen.getByText("select-two"));

  await waitFor(() =>
    expect(document.body).toHaveClass(LIBRARY_SELECTING_BODY_CLASS),
  );
  expect(screen.getByText("library.selection.count")).toBeInTheDocument();
  expect(screen.getByText("library.selection.selectAll")).toBeInTheDocument();
  expect(screen.getByText("library.bulk.favorite")).toBeInTheDocument();

  fireEvent.click(screen.getByLabelText("library.selection.exit"));

  await waitFor(() =>
    expect(document.body).not.toHaveClass(LIBRARY_SELECTING_BODY_CLASS),
  );
  expect(screen.queryByText("library.selection.count")).toBeNull();
});

it("renders the short single-line bulk labels", async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  renderSelection(client);
  fireEvent.click(screen.getByText("select-two"));

  for (const key of [
    "library.mobile.bulkStatus",
    "library.mobile.bulkCollection",
    "library.bulk.favorite",
    "library.bulk.visibility",
    "library.bulk.remove",
  ]) {
    expect(screen.getByText(key)).toHaveClass("whitespace-nowrap");
  }

  expect(screen.queryByText("library.bulk.changeStatus")).toBeNull();
  expect(screen.queryByText("library.bulk.addToCollection")).toBeNull();
});

it("favorites the mobile selection", async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 2 });

  renderSelection(client);
  fireEvent.click(screen.getByText("select-two"));
  fireEvent.click(screen.getByText("library.bulk.favorite"));

  await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
  expect(bulkSpy.mock.calls[0][0]).toEqual({
    entryIds: ["entry-1", "entry-2"],
    action: {
      type: BulkFavoriteActionDto.type.FAVORITE,
      isFavorite: true,
    },
  });
});
