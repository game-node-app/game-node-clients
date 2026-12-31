// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  CollectionsEntriesService,
  ConnectionsService,
  GameRepositoryService,
  PlaytimeService,
  ReviewsService,
  StatisticsService,
} from "@repo/wrapper/server";
import { renderDaily } from "../daily/dailyTestUtils";
import { HomeV5Hero } from "../../../../../packages/ui/src/components/home/v5/hero/HomeV5Hero";
import { HomeV5FirstVisitHero } from "../../../../../packages/ui/src/components/home/v5/first-visit/HomeV5FirstVisitHero";

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "me" }),
);
vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en" },
  }),
}));

let viewportWidth = 1440;

/** Matches the handful of min/max-width queries the app uses. */
function matchesQuery(query: string, width: number): boolean {
  const match = /\((min|max)-width:\s*([\d.]+)(em|px)\)/.exec(query);
  if (!match) return false;
  const value = Number(match[2]) * (match[3] === "em" ? 16 : 1);
  return match[1] === "min" ? width >= value : width <= value;
}

function stubViewportMatchMedia() {
  window.matchMedia = (query: string) =>
    ({
      matches: matchesQuery(query, viewportWidth),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }) as unknown as MediaQueryList;
}

const game = (id: number) => ({
  id,
  name: `Game ${id}`,
  cover: null,
  artworks: [],
  screenshots: [],
  genres: [],
});

const playtime = (gameId: number) => ({
  gameId,
  source: "manual",
  totalPlaytimeSeconds: 3600,
  lastPlayedDate: `2026-11-${String(28 - gameId).padStart(2, "0")}T10:00:00.000Z`,
});

const allPlaytimes = Array.from({ length: 18 }, (_, index) =>
  playtime(index + 1),
);

beforeEach(() => {
  viewportWidth = 1440;
  stubViewportMatchMedia();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(
    PlaytimeService,
    "playtimeControllerFindAllByUserIdWithFiltersV1",
  ).mockImplementation(((_userId: string, dto: { limit?: number }) =>
    Promise.resolve({
      data: allPlaytimes.slice(0, dto.limit ?? allPlaytimes.length),
    })) as never);
  vi.spyOn(
    PlaytimeService,
    "playtimeControllerFindAllByUserIdAndGameIdV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockImplementation(((dto: { gameIds?: number[] }) =>
    Promise.resolve((dto.gameIds ?? []).map(game))) as never);
  vi.spyOn(
    StatisticsService,
    "statisticsControllerFindRankingsV1",
  ).mockResolvedValue({
    items: Array.from({ length: 18 }, (_, index) => ({
      sourceId: index + 1,
    })),
  } as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntriesByGameIdsV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockResolvedValue(null as never);
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 20, collections: [] } as never);
  vi.spyOn(
    ConnectionsService,
    "connectionsControllerFindOwnV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockResolvedValue(null as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const coverButtons = () =>
  Array.from(
    document.querySelectorAll('[data-slot="home-v5-cover-row"] [data-console-tile]'),
  );

it.each([
  [9, "base", 1440, 10],
  [10, "large", 1600, 14],
  [12, "wide", 1920, 16],
  [14, "ultrawide", 2560, 18],
] as const)(
  "shows %i covers on web at the %s viewport",
  async (covers, _tier, width, playtimeLimit) => {
    viewportWidth = width;
    renderDaily(<HomeV5Hero layout={"web"} />);

    await waitFor(() => expect(coverButtons()).toHaveLength(covers));
    expect(
      PlaytimeService.playtimeControllerFindAllByUserIdWithFiltersV1,
    ).toHaveBeenCalledWith(
      "me",
      expect.objectContaining({ limit: playtimeLimit }),
    );
  },
);

it.each([
  ["base", 1440],
  ["large", 1600],
] as const)(
  "keeps the hero trending request at 10 on the %s tier",
  async (_tier, width) => {
    viewportWidth = width;
    vi.spyOn(
      PlaytimeService,
      "playtimeControllerFindAllByUserIdWithFiltersV1",
    ).mockResolvedValue({ data: [] } as never);
    vi.spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindAllByLibraryIdV1",
    ).mockResolvedValue({ data: [] } as never);

    renderDaily(<HomeV5Hero layout={"web"} />);

    await waitFor(() =>
      expect(
        StatisticsService.statisticsControllerFindRankingsV1,
      ).toHaveBeenCalled(),
    );
    const limits = (
      StatisticsService.statisticsControllerFindRankingsV1 as unknown as {
        mock: { calls: Array<[{ limit?: number }]> };
      }
    ).mock.calls.map(([request]) => request.limit);
    expect(limits).toEqual([10]);
  },
);

it.each([
  [7, "base", 1440],
  [10, "large", 1600],
  [12, "wide", 1920],
  [14, "ultrawide", 2560],
] as const)(
  "shows %i first-visit covers on web at the %s viewport",
  async (covers, _tier, width) => {
    viewportWidth = width;
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindAvailableConnectionsV1",
    ).mockResolvedValue([] as never);
    renderDaily(<HomeV5FirstVisitHero layout={"web"} />);

    await waitFor(() =>
      expect(
        document.querySelectorAll("[data-v5-first-visit-covers] button"),
      ).toHaveLength(covers),
    );
  },
);

it("keeps the mobile layout at 9 covers on an ultrawide viewport", async () => {
  viewportWidth = 2560;
  renderDaily(<HomeV5Hero layout={"mobile"} />);

  await waitFor(() => expect(coverButtons()).toHaveLength(9));
  expect(
    PlaytimeService.playtimeControllerFindAllByUserIdWithFiltersV1,
  ).toHaveBeenCalledWith("me", expect.objectContaining({ limit: 10 }));
  expect(screen.getByText("Game 1")).toBeTruthy();
});

it("links web covers to their game page", async () => {
  renderDaily(<HomeV5Hero layout={"web"} />);

  await waitFor(() => expect(coverButtons()).toHaveLength(9));
  expect(coverButtons()[1].getAttribute("href")).toBe("/game/2");
});

it("only selects another cover on the first tap", async () => {
  renderDaily(<HomeV5Hero layout={"web"} />);

  await waitFor(() => expect(coverButtons()).toHaveLength(9));
  const cover = coverButtons()[1];
  const tap = () => {
    fireEvent.pointerDown(cover, { pointerType: "touch" });
    return fireEvent.click(cover, { detail: 1 });
  };

  // `fireEvent` returns false when the navigation was prevented.
  expect(tap()).toBe(false);
  expect(cover.getAttribute("aria-current")).toBe("true");
  expect(tap()).toBe(true);
});
