// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  CollectionsEntriesService,
  ConnectionsService,
  DailyService,
  GameRepositoryService,
  OnboardingService,
  StatisticsService,
} from "@repo/wrapper/server";
import {
  renderDaily,
  stubMatchMedia,
  todayResponse,
} from "../daily/dailyTestUtils";
import { HomeV5DailyPlayable } from "../../../../../packages/ui/src/components/home/v5/visitor/HomeV5DailyPlayable";
import { HomeV5VisitorHero } from "../../../../../packages/ui/src/components/home/v5/visitor/HomeV5VisitorHero";
import { HomeV5FirstVisitHero } from "../../../../../packages/ui/src/components/home/v5/first-visit/HomeV5FirstVisitHero";

const TEST_TODAY = "2026-12-14";

const mocks = vi.hoisted(() => ({ userId: "me" as string | undefined }));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => mocks.userId }),
);
vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${Object.values(options).join(",")}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();

const fakeGame = (id: number) => ({
  id,
  name: `Game ${id}`,
  source: "MYSQL",
  cover: {
    url: `https://images.igdb.com/igdb/image/upload/t_cover_big/game${id}.jpg`,
  },
  artworks: [],
  screenshots: [],
  genres: [{ name: "Platformer" }, { name: "Adventure" }],
});

const playResponse = (overrides: Record<string, unknown> = {}) =>
  ({
    puzzleId: 1,
    number: 42,
    date: TEST_TODAY,
    mode: "cover",
    maxAttempts: 6,
    attempts: 0,
    status: "in_progress",
    feedback: [],
    hints: { imageTokens: ["token-1"] },
    hintAvailable: false,
    hintAt: null,
    ...overrides,
  }) as never;

const seedLocalResult = (overrides: Record<string, unknown> = {}) => {
  localStorage.setItem(
    "gamenode-daily-results",
    JSON.stringify({
      1: {
        puzzleId: 1,
        mode: "cover",
        number: 42,
        date: TEST_TODAY,
        guesses: [10, 11, 12],
        hintAt: null,
        status: "won",
        attempts: 3,
        finishedAt: `${TEST_TODAY}T12:00:00.000Z`,
        results: ["wrong", "wrong", "correct"],
        ...overrides,
      },
    }),
  );
};

beforeEach(() => {
  mocks.userId = undefined;
  vi.spyOn(DailyService, "dailyControllerFindTodayV1").mockResolvedValue(
    todayResponse({ date: TEST_TODAY }),
  );
  vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
    playResponse(),
  );
  vi.spyOn(
    StatisticsService,
    "statisticsControllerFindRankingsV1",
  ).mockResolvedValue({
    items: [1, 2, 3].map((sourceId) => ({ sourceId })),
  } as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockImplementation(((dto: { gameIds?: number[] }) =>
    Promise.resolve((dto.gameIds ?? []).map(fakeGame))) as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntriesByGameIdsV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 2 } as never);
  vi.spyOn(
    ConnectionsService,
    "connectionsControllerFindAvailableConnectionsV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    ConnectionsService,
    "connectionsControllerFindOwnV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    OnboardingService,
    "onboardingControllerSaveGamesV1",
  ).mockResolvedValue({ createdGameIds: [1] } as never);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("HomeV5DailyPlayable", () => {
  it("shows the playing state of today's Cover puzzle with the Chutar button disabled", async () => {
    renderDaily(<HomeV5DailyPlayable layout={"web"} />);

    await screen.findByText("home.v5.visitor.daily.question");
    expect(
      screen.getByText(
        "home.v5.visitor.daily.eyebrow:42,daily.modes.cover.name",
      ),
    ).toBeTruthy();
    expect(screen.getByText("home.v5.visitor.daily.lives:6")).toBeTruthy();
    expect(
      screen.getByText("home.v5.visitor.daily.playingFootnote"),
    ).toBeTruthy();
    const submit = screen.getByRole("button", { name: "daily.guess.submit" });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows the result of the last finished puzzle with the day streak", async () => {
    seedLocalResult();
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
      playResponse({
        status: "won",
        attempts: 3,
        answer: {
          id: 7,
          name: "Celeste",
          slug: "celeste",
          coverUrl:
            "https://images.igdb.com/igdb/image/upload/t_cover_big/celeste.jpg",
          year: 2018,
        },
      }),
    );

    renderDaily(<HomeV5DailyPlayable layout={"web"} />);

    await screen.findByText("Celeste");
    expect(screen.getByText("daily.result.wonOf:3,6")).toBeTruthy();
    expect(screen.getByText("home.v5.visitor.daily.streakDay:1")).toBeTruthy();
    expect(
      screen
        .getByText("home.v5.visitor.daily.saveStreak")
        .closest("a")
        ?.getAttribute("href"),
    ).toContain("redirectTo=");
    expect(
      screen.getByText("home.v5.visitor.daily.next:daily.modes.artwork.name"),
    ).toBeTruthy();
  });

  it("uses the neutral miss copy when the visitor lost", async () => {
    seedLocalResult({ status: "lost", attempts: 6 });
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
      playResponse({
        status: "lost",
        attempts: 6,
        answer: {
          id: 7,
          name: "Celeste",
          slug: "celeste",
          coverUrl: null,
          year: 2018,
        },
      }),
    );

    renderDaily(<HomeV5DailyPlayable layout={"mobile"} />);

    await screen.findByText("Celeste");
    expect(screen.getByText("home.v5.visitor.daily.lost")).toBeTruthy();
    expect(screen.queryByText(/daily\.result\.wonOf/)).toBeNull();
  });
});

describe("HomeV5VisitorHero", () => {
  it("shows the value proposition before the visitor plays", async () => {
    renderDaily(<HomeV5VisitorHero layout={"web"} />);

    expect(screen.getByText("home.v5.visitor.hero.title")).toBeTruthy();
    expect(screen.getByText("home.v5.visitor.hero.description")).toBeTruthy();
    await screen.findByText("home.v5.visitor.hero.trendingLabel:Game 1");
    await screen.findByText("home.v5.visitor.daily.question");
  });

  it("switches to the day 1 hit copy after playing today's Daily", async () => {
    seedLocalResult();
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
      playResponse({
        status: "won",
        attempts: 3,
        answer: {
          id: 7,
          name: "Celeste",
          slug: "celeste",
          coverUrl: null,
          year: 2018,
        },
      }),
    );

    renderDaily(<HomeV5VisitorHero layout={"mobile"} />);

    await screen.findByText("home.v5.visitor.hero.titleWon:1");
    expect(
      screen.getByText("home.v5.visitor.hero.descriptionPlayedShort"),
    ).toBeTruthy();
    // M2b: after playing, mobile has no clear sign-up button under the Daily card.
    expect(screen.queryByText("home.v5.visitor.hero.signUp")).toBeNull();
  });

  it("keeps the clear sign-up button under the Daily card on mobile before playing", async () => {
    renderDaily(<HomeV5VisitorHero layout={"mobile"} />);

    await screen.findByText("home.v5.visitor.daily.question");
    expect(
      screen.getByText("home.v5.visitor.hero.signUp").closest("a"),
    ).toBeTruthy();
  });
});

describe("HomeV5FirstVisitHero", () => {
  it("counts the shelf total and saves a marked game as finished", async () => {
    mocks.userId = "me";
    renderDaily(<HomeV5FirstVisitHero layout={"web"} />);

    await screen.findByText("home.v5.firstVisit.progress:2");
    const add = await screen.findByRole("button", {
      name: "home.v5.firstVisit.addGame:Game 1",
    });
    expect(add.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(add);

    await waitFor(() =>
      expect(
        OnboardingService.onboardingControllerSaveGamesV1,
      ).toHaveBeenCalledWith({
        picks: [
          {
            gameId: 1,
            status: "finished",
            isFavorite: false,
          },
        ],
      }),
    );
    await waitFor(() => expect(add.getAttribute("aria-pressed")).toBe("true"));
  });

  it("shows already-shelved games checked and interleaved with unmarked tiles", async () => {
    mocks.userId = "me";
    vi.spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindOwnEntriesByGameIdsV1",
    ).mockResolvedValue([{ gameId: 2 }] as never);

    renderDaily(<HomeV5FirstVisitHero layout={"web"} />);

    const marked = await screen.findByRole("button", {
      name: "home.v5.firstVisit.markedGame:Game 2",
    });
    expect(marked.getAttribute("aria-pressed")).toBe("true");
    expect((marked as HTMLButtonElement).disabled).toBe(true);
    const labels = Array.from(
      document.querySelectorAll("[data-v5-first-visit-covers] button"),
    ).map((button) => button.getAttribute("aria-label"));
    expect(labels).toEqual([
      "home.v5.firstVisit.markedGame:Game 2",
      "home.v5.firstVisit.addGame:Game 1",
      "home.v5.firstVisit.addGame:Game 3",
    ]);
  });

  it("shows the importing label while a connected store is syncing", async () => {
    mocks.userId = "me";
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnV1",
    ).mockResolvedValue([
      {
        id: 1,
        type: "steam",
        isImporterViable: true,
        authStatus: "connected",
        lastSyncedAt: null,
      },
    ] as never);
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindAvailableConnectionsV1",
    ).mockResolvedValue([{ type: "steam", isImporterViable: true }] as never);

    renderDaily(<HomeV5FirstVisitHero layout={"mobile"} />);

    await screen.findByText("home.v5.firstVisit.importing");
  });
});
