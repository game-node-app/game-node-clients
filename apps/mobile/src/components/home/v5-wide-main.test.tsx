// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import {
  CapturesService,
  CollectionsEntriesService,
  GameRepositoryService,
  ReviewsService,
  StatisticsService,
} from "@repo/wrapper/server";
import { renderDaily, stubMatchMedia } from "../daily/dailyTestUtils";
import {
  V5_LARGE_QUERY,
  V5_ULTRAWIDE_QUERY,
  V5_WIDE_QUERY,
  type V5WideTier,
} from "../../../../../packages/ui/src/components/home/v5/shared/wideTier";
import { HomeV5Trending } from "../../../../../packages/ui/src/components/home/v5/main/HomeV5Trending";
import { HomeV5Captures } from "../../../../../packages/ui/src/components/home/v5/main/HomeV5Captures";

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => undefined }),
);
vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));
vi.mock(
  "../../../../../packages/ui/src/components/captures/upload/CaptureUploadModal",
  () => ({
    CaptureUploadModal: () => null,
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal",
  () => ({
    CaptureViewerModal: () => null,
  }),
);
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${Object.values(options).join(",")}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();

/** Media queries are answered from the active tier; everything else matches false. */
function stubWideMatchMedia(tier: V5WideTier) {
  window.matchMedia = (query: string) => {
    const large = tier !== "base";
    const wide = tier === "wide" || tier === "ultrawide";
    const ultrawide = tier === "ultrawide";
    const matches =
      query === V5_LARGE_QUERY
        ? large
        : query === V5_WIDE_QUERY
          ? wide
          : query === V5_ULTRAWIDE_QUERY
            ? ultrawide
            : false;

    return {
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    } as unknown as MediaQueryList;
  };
}

const fakeGame = (id: number) => ({
  id,
  name: `Game ${id}`,
  source: "MYSQL",
  cover: {
    url: `https://images.igdb.com/igdb/image/upload/t_cover_big/game${id}.jpg`,
  },
  artworks: [],
  screenshots: [],
  genres: [{ name: "Platformer" }],
});

const fakeCaptureGroup = (index: number) => ({
  id: `group-${index}`,
  author: { id: `user-${index}`, username: `user${index}` },
  game: { id: index, name: `Game ${index}` },
  createdAt: "2026-12-14T12:00:00.000Z",
  captures: [
    {
      id: `capture-${index}`,
      imageUrl: `https://images.example/capture${index}.jpg`,
      storageKey: `capture-${index}`,
      caption: "A nice view",
      viewerShouldBlur: false,
      game: { id: index, name: `Game ${index}` },
      author: { id: `user-${index}`, username: `user${index}` },
      createdAt: "2026-12-14T12:00:00.000Z",
    },
  ],
});

beforeEach(() => {
  vi.spyOn(
    StatisticsService,
    "statisticsControllerFindRankingsV1",
  ).mockResolvedValue({
    items: Array.from({ length: 10 }, (_, index) => ({
      sourceId: index + 1,
    })),
  } as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockImplementation(((dto: { gameIds?: number[] }) =>
    Promise.resolve((dto.gameIds ?? []).map(fakeGame))) as never);
  vi.spyOn(
    ReviewsService,
    "reviewsControllerGetScoreForGameIdV1",
  ).mockResolvedValue({
    median: null,
    distribution: { total: 0 },
  } as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntriesByGameIdsV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(CapturesService, "capturesControllerGetFeedV1").mockResolvedValue({
    data: Array.from({ length: 10 }, (_, index) => fakeCaptureGroup(index)),
    hasNextPage: false,
    nextCursor: null,
  } as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function expectTrendingCovers(tier: V5WideTier, expectedCovers: number) {
  stubWideMatchMedia(tier);
  renderDaily(<HomeV5Trending layout={"web"} />);

  await screen.findByText("Game 1");
  await waitFor(() =>
    expect(
      document.querySelectorAll('[data-slot="home-v5-trending-cover"]').length,
    ).toBe(expectedCovers),
  );
  expect(
    document.querySelectorAll('[data-slot="home-v5-trending-spotlight"]')
      .length,
  ).toBe(1);
  expect(
    StatisticsService.statisticsControllerFindRankingsV1,
  ).toHaveBeenCalledWith(
    expect.objectContaining({ limit: expectedCovers + 1 }),
  );
}

async function expectCaptureTiles(tier: V5WideTier, expectedCaptures: number) {
  stubWideMatchMedia(tier);
  renderDaily(<HomeV5Captures layout={"web"} />);

  await waitFor(() =>
    expect(
      document.querySelectorAll('[data-slot="home-v5-capture-tile"]').length,
    ).toBe(expectedCaptures),
  );
  expect(document.querySelectorAll('[data-variant="hero"]').length).toBe(1);
  expect(document.querySelectorAll('[data-variant="small"]').length).toBe(
    expectedCaptures - 1,
  );
  // Hero plus one column (328px) per pair of secondary captures.
  const layoutRow = document.querySelector(
    '[data-slot="home-v5-captures"] > div:last-child',
  );
  expect(layoutRow?.children.length).toBe(
    1 + Math.ceil((expectedCaptures - 1) / 2),
  );
  expect(CapturesService.capturesControllerGetFeedV1).toHaveBeenCalledWith(
    "all",
    undefined,
    undefined,
    expectedCaptures,
  );
}

describe("Home V5 wide main sections", () => {
  it("shows three trending covers at the base tier", async () => {
    await expectTrendingCovers("base", 3);
  });

  it("shows four trending covers at the large tier", async () => {
    await expectTrendingCovers("large", 4);
  });

  it("shows five trending covers at the wide tier", async () => {
    await expectTrendingCovers("wide", 5);
  });

  it("shows seven trending covers at the ultrawide tier", async () => {
    await expectTrendingCovers("ultrawide", 7);
  });

  it("shows three captures in one column at the base tier", async () => {
    await expectCaptureTiles("base", 3);
  });

  it("shows three captures in one column at the large tier", async () => {
    await expectCaptureTiles("large", 3);
  });

  it("shows five captures in two columns at the wide tier", async () => {
    await expectCaptureTiles("wide", 5);
  });

  it("shows seven captures in three columns at the ultrawide tier", async () => {
    await expectCaptureTiles("ultrawide", 7);
  });

  it("keeps the mobile trending row at six covers on a wide viewport", async () => {
    stubWideMatchMedia("wide");
    renderDaily(<HomeV5Trending layout={"mobile"} />);

    await waitFor(() =>
      expect(
        document.querySelectorAll('[data-slot="home-v5-trending-cover"]')
          .length,
      ).toBe(6),
    );
    expect(
      StatisticsService.statisticsControllerFindRankingsV1,
    ).toHaveBeenCalledWith(expect.objectContaining({ limit: 6 }));
  });

  it("keeps the mobile captures card at one capture on a wide viewport", async () => {
    stubWideMatchMedia("wide");
    renderDaily(<HomeV5Captures layout={"mobile"} />);

    await waitFor(() =>
      expect(
        document.querySelectorAll('[data-slot="home-v5-capture-tile"]').length,
      ).toBe(1),
    );
    expect(document.querySelectorAll('[data-variant="mobile"]').length).toBe(1);
    expect(CapturesService.capturesControllerGetFeedV1).toHaveBeenCalledWith(
      "all",
      undefined,
      undefined,
      3,
    );
  });

  it.each([
    ["web", "home.v5.main.trending.exploreWeb"],
    ["mobile", "home.v5.main.trending.exploreMobile"],
  ])(
    "links the %s trending Explore action to /explore/games",
    async (layout, label) => {
      stubWideMatchMedia("base");
      renderDaily(<HomeV5Trending layout={layout as "web" | "mobile"} />);

      const action = await screen.findByText(label);
      const link = action.closest("a");

      expect(link?.getAttribute("href")).toBe("/explore/games");
    },
  );
});
