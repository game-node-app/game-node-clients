// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CollectionsEntriesService,
  GameRepositoryService,
  LibrariesService,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibraryFiltersPopover } from "../../../../../../packages/ui/src/components/library/filters/LibraryFiltersPopover";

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

function renderPopover(onClose = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: "/library/owner-1",
    query: new URLSearchParams(""),
    back: vi.fn(),
    push,
  };

  render(
    <UIProvider hooks={{ useRouter: () => router }}>
      <QueryClientProvider client={client}>
        <I18nProvider language="pt-BR">
          <MantineProvider
            theme={DEFAULT_MANTINE_THEME}
            forceColorScheme="dark"
          >
            <LibraryProvider ownerId="owner-1">
              <LibraryFiltersPopover opened onClose={onClose}>
                <button type="button">Filtros</button>
              </LibraryFiltersPopover>
            </LibraryProvider>
          </MantineProvider>
        </I18nProvider>
      </QueryClientProvider>
    </UIProvider>,
  );

  return onClose;
}

beforeEach(() => {
  setupDom();
  push.mockClear();
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({
    total: 248,
    favorites: 18,
    outsideAnyCollection: 71,
    hasCustomCover: 3,
    hasReview: 20,
    unrated: 7,
    statuses: [
      { value: "playing", count: 37 },
      { value: "finished", count: 112 },
    ],
    platforms: [{ value: 6, count: 131 }],
    genres: [{ value: 12, count: 33 }],
    categories: [
      { value: 0, count: 231 },
      { value: 1, count: 12 },
    ],
    collections: [{ collectionId: "collection-1", count: 24, gameIds: [] }],
    visibility: [
      { value: "public", count: 200 },
      { value: "private", count: 48 },
    ],
  });
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetResourceV1",
  ).mockImplementation(((resourceName: string) => {
    if (resourceName === "platforms") {
      return [
        { id: 6, name: "PC (Microsoft Windows)", abbreviation: "PC" },
      ] as never;
    }
    if (resourceName === "genres") {
      return [{ id: 12, name: "RPG" }] as never;
    }
    return [] as never;
  }) as never);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({
    userId: "owner-1",
    collections: [{ id: "collection-1", name: "Backlog curto" }],
  } as never);
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("keeps the applied query untouched until the footer confirms", async () => {
  const onClose = renderPopover();
  const option = document.querySelector(
    '[data-filter-option="status:playing"]',
  );
  expect(option).not.toBeNull();

  fireEvent.click(option!);
  expect(push).not.toHaveBeenCalled();

  fireEvent.click(
    document.querySelector('[data-slot="library-filters-apply"]')!,
  );

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  expect(push.mock.calls[0][0]).toBe("/library/owner-1?status=playing");
  expect(push.mock.calls[0][1]).toEqual({
    replace: true,
    shallow: true,
    scroll: false,
  });
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("sends match=any to the URL only after applying", async () => {
  renderPopover();

  fireEvent.click(document.querySelector('[data-match-mode="any"]')!);
  expect(push).not.toHaveBeenCalled();

  fireEvent.click(
    document.querySelector('[data-slot="library-filters-apply"]')!,
  );

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  expect(push.mock.calls[0][0]).toBe("/library/owner-1?match=any");
});

it("clears every filter group from the draft, keeping the sort", async () => {
  renderPopover();

  fireEvent.click(
    document.querySelector('[data-filter-option="status:finished"]')!,
  );
  fireEvent.click(
    document.querySelector('[data-slot="library-filters-clear"]')!,
  );
  fireEvent.click(
    document.querySelector('[data-slot="library-filters-apply"]')!,
  );

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  expect(push.mock.calls[0][0]).toBe("/library/owner-1");
});

it("shows the active count badge and keeps the playtime slider and inputs in sync", async () => {
  renderPopover();

  await waitFor(() =>
    expect(
      document.querySelector('[data-filter-group="status"]'),
    ).not.toBeNull(),
  );

  fireEvent.click(
    document.querySelector('[data-filter-option="status:playing"]')!,
  );
  fireEvent.click(
    document.querySelector('[data-filter-option="status:finished"]')!,
  );
  const statusBadge = document.querySelector(
    '[data-filter-group="status"] [data-slot="library-count-badge"]',
  );
  expect(statusBadge).toHaveTextContent("2");

  const playtimeBadge = document.querySelector(
    '[data-filter-group="playtime"] [data-slot="library-count-badge"]',
  );
  expect(playtimeBadge).toBeNull();

  fireEvent.click(
    document.querySelector('[data-filter-option="playtime:5to20h"]')!,
  );

  const [minThumb, maxThumb] = screen.getAllByRole("slider");
  expect(minThumb).toHaveAttribute("aria-valuenow", "5");
  expect(maxThumb).toHaveAttribute("aria-valuenow", "20");
  expect(
    document.querySelector('[data-slot="library-filter-playtime-min"]'),
  ).toHaveValue(5);
  expect(
    document.querySelector('[data-slot="library-filter-playtime-max"]'),
  ).toHaveValue(20);
  expect(
    document.querySelector(
      '[data-filter-group="playtime"] [data-slot="library-count-badge"]',
    ),
  ).toHaveTextContent("1");

  fireEvent.change(
    document.querySelector('[data-slot="library-filter-playtime-max"]')!,
    { target: { value: "30" } },
  );
  expect(screen.getAllByRole("slider")[1]).toHaveAttribute(
    "aria-valuenow",
    "30",
  );

  fireEvent.click(
    document.querySelector('[data-slot="library-filters-apply"]')!,
  );

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  const params = new URLSearchParams(push.mock.calls[0][0].split("?")[1]);
  expect(params.get("playtimeMinSeconds")).toBe("18000");
  expect(params.get("playtimeMaxSeconds")).toBe("108000");
});

it("writes every filter group to its own draft field", async () => {
  renderPopover();

  await waitFor(() => {
    expect(
      document.querySelector('[data-filter-option="platform:6"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-filter-option="genre:12"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-filter-option="collection:collection-1"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-filter-option="visibility:private"]'),
    ).not.toBeNull();
  });

  fireEvent.click(
    document.querySelector('[data-filter-option="status:playing"]')!,
  );
  fireEvent.click(
    document.querySelector('[data-filter-option="platform:6"]')!,
  );
  fireEvent.click(document.querySelector('[data-filter-option="genre:12"]')!);
  fireEvent.click(
    document.querySelector('[data-filter-option="collection:collection-1"]')!,
  );
  fireEvent.click(
    document.querySelector(
      '[data-filter-option="collections:notInCollection"]',
    )!,
  );
  fireEvent.click(
    screen.getByRole("switch", { name: "Só favoritos" }),
  );
  fireEvent.click(
    screen.getByRole("switch", { name: "Capa personalizada" }),
  );
  fireEvent.click(
    screen.getByRole("switch", { name: "Com review escrita" }),
  );
  fireEvent.click(document.querySelector('[data-filter-option="rating:4"]')!);
  fireEvent.click(
    document.querySelector('[data-filter-option="rating:includeUnrated"]')!,
  );
  fireEvent.click(
    document.querySelector('[data-filter-option="playtime:5to20h"]')!,
  );
  fireEvent.change(
    document.querySelector('[data-slot="library-filter-release-year-from"]')!,
    { target: { value: "2010" } },
  );
  fireEvent.click(
    document.querySelector('[data-filter-option="added:year"]')!,
  );
  fireEvent.click(
    document.querySelector('[data-filter-option="contentType:dlc"]')!,
  );
  fireEvent.click(
    document.querySelector('[data-filter-option="visibility:private"]')!,
  );

  // Nothing reached the URL before confirming.
  expect(push).not.toHaveBeenCalled();

  fireEvent.click(
    document.querySelector('[data-slot="library-filters-apply"]')!,
  );

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  const params = new URLSearchParams(push.mock.calls[0][0].split("?")[1]);
  expect(params.get("status")).toBe("playing");
  expect(params.get("platformIds")).toBe("6");
  expect(params.get("genreIds")).toBe("12");
  expect(params.get("collectionIds")).toBe("collection-1");
  expect(params.get("notInCollection")).toBe("1");
  expect(params.get("isFavorite")).toBe("1");
  expect(params.get("hasCustomCover")).toBe("1");
  expect(params.get("hasReview")).toBe("1");
  expect(params.get("minRating")).toBe("4");
  expect(params.get("includeUnrated")).toBe("1");
  expect(params.get("playtimeMinSeconds")).toBe("18000");
  expect(params.get("playtimeMaxSeconds")).toBe("71999");
  expect(params.get("releaseYearFrom")).toBe("2010");
  expect(params.get("added")).toBe("year");
  expect(params.get("types")).toBe("main,dlc,remake");
  expect(params.get("visibility")).toBe("private");
});
