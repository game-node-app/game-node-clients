// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import {
  CollectionsEntriesService,
  ConnectionsService,
  GameRepositoryService,
  PlaytimeService,
  ReviewsService,
  StatisticsService,
} from "@repo/wrapper/server";
import { renderDaily, stubMatchMedia } from "../daily/dailyTestUtils";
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

stubMatchMedia();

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
  lastPlayedDate: `2026-12-0${9 - gameId}T10:00:00.000Z`,
});

beforeEach(() => {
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
  ).mockResolvedValue({ data: [playtime(1), playtime(2)] } as never);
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
  ).mockResolvedValue({ items: [{ sourceId: 1 }, { sourceId: 2 }] } as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntriesByGameIdsV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockImplementation(((gameId: number) =>
    Promise.resolve({
      id: `entry-${gameId}`,
      gameId,
      libraryUserId: "me",
      status: "playing",
      collections: [],
      createdAt: "2026-01-01T00:00:00.000Z",
    })) as never);
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 8, collections: [] } as never);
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
  vi.useRealTimers();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const title = () => screen.getByRole("heading", { level: 1 }).textContent;

it.each([
  ["signed-in", HomeV5Hero],
  ["first visit", HomeV5FirstVisitHero],
])("keeps the %s search field mounted and focused", async (_name, Hero) => {
  // Same wiring as the web page: the query of the field collapses the hero.
  function Page() {
    const [query, setQuery] = useState("");
    return (
      <Hero
        layout={"web"}
        search={
          <input
            aria-label="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        }
        searchActive={query.length > 0}
      />
    );
  }
  renderDaily(<Page />);
  const input = await screen.findByLabelText("search");
  input.focus();

  for (const value of ["zelda", ""]) {
    fireEvent.change(input, { target: { value } });
    expect(screen.getByLabelText("search")).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(
      value ? 0 : 1,
    );
  }
});

it("stops the cover autoplay while a menu of the focused game is open", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  renderDaily(<HomeV5Hero layout={"mobile"} />);
  const more = await screen.findByRole("button", {
    name: "home.v5.hero.actions.more",
  });
  expect(title()).toBe("Game 1");

  fireEvent.click(more);
  await act(() => vi.advanceTimersByTimeAsync(20_000));
  expect(title()).toBe("Game 1");

  fireEvent.click(more);
  await act(() => vi.advanceTimersByTimeAsync(8_500));
  expect(title()).toBe("Game 2");
});
