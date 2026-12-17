// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  DailyPlayResponseDto,
  DailyService,
  GameRepositoryService,
} from "@repo/wrapper/server";
import { useDailyPlay } from "../../../../../packages/ui/src/components/daily/hooks/useDailyPlay";
import { DailyPlayView } from "../../../../../packages/ui/src/components/daily/view/DailyPlayView";
import { setAnalyticsSink } from "../../../../../packages/ui/src/util/analytics";
import {
  createTestQueryClient,
  playResponse,
  renderDaily,
  stubMatchMedia,
  todayResponse,
} from "./dailyTestUtils";

const mocks = vi.hoisted(() => ({
  userId: undefined as string | undefined,
}));

const analyticsEvents: Array<{ name: string; properties: unknown }> = [];

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => ({
      data: mocks.userId ? { user: { id: mocks.userId } } : null,
      isPending: false,
    }),
  },
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.mode ? `${key}:${options.mode}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();

const won = playResponse({
  attempts: 2,
  status: DailyPlayResponseDto.status.WON,
  feedback: [
    {
      gameId: 10,
      name: "Wrong game",
      result: "wrong" as never,
      commonGenres: [],
      commonPlatforms: [],
    },
    {
      gameId: 11,
      name: "Answer",
      result: "correct" as never,
      commonGenres: [],
      commonPlatforms: [],
    },
  ],
  answer: {
    id: 11,
    name: "Answer",
    slug: "answer",
    coverUrl: null,
    year: 2001,
  },
});

function renderPlay(
  puzzleId = 1,
  options?: Parameters<typeof useDailyPlay>[1],
) {
  const client = createTestQueryClient();
  const view = renderHook(() => useDailyPlay(puzzleId, options), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return { ...view, client };
}

beforeEach(() => {
  analyticsEvents.length = 0;
  setAnalyticsSink((name, properties) => {
    analyticsEvents.push({ name, properties });
  });
  vi.spyOn(DailyService, "dailyControllerFindTodayV1").mockResolvedValue(
    todayResponse() as never,
  );
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([] as never);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  setAnalyticsSink(() => {});
  setAnalyticsSink(null);
  mocks.userId = undefined;
  vi.restoreAllMocks();
});

describe("DailyPlayView", () => {
  it("renders today's finished play with stepper, archive link and next mode", async () => {
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
      won as never,
    );
    renderDaily(<DailyPlayView mode={"cover"} />);

    await screen.findByText("Answer", { selector: "h2" });
    expect(
      screen.getByRole("navigation", { name: "GameNode Daily" }),
    ).toBeTruthy();
    expect(screen.getByText("GameNode Daily", { selector: "h1" })).toBeTruthy();
    expect(
      screen.getByText("daily.modes.cover.name", { selector: "h1 + p" }),
    ).toBeTruthy();
    const archive = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href") === "/daily/cover/archive");
    expect(archive.length).toBeGreaterThan(0);
    const next = screen.getByText(
      "daily.result.nextMode:daily.modes.artwork.name",
    );
    expect(next.closest("a")?.getAttribute("href")).toBe("/daily/artwork");
    expect(screen.getByText("daily.share.title")).toBeTruthy();
  });

  it("renders an archive play without the stepper or next-mode button", async () => {
    const play = vi
      .spyOn(DailyService, "dailyControllerPlayV1")
      .mockResolvedValue({ ...won, puzzleId: 5 } as never);
    renderDaily(<DailyPlayView mode={"cover"} puzzleId={5} />);

    await screen.findByText("Answer", { selector: "h2" });
    expect(play.mock.calls[0][0]).toBe(5);
    expect(
      screen.queryByRole("navigation", { name: "GameNode Daily" }),
    ).toBeNull();
    expect(screen.queryByText(/daily\.result\.nextMode/)).toBeNull();
    expect(
      screen
        .getAllByRole("link")
        .some((link) => link.getAttribute("href") === "/daily/cover/archive"),
    ).toBe(true);
    expect(screen.queryByText("daily.ranking.guestWarning.title")).toBeNull();
  });

  it("warns guests on today's daily to sign in before finishing", async () => {
    mocks.userId = undefined;
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
      won as never,
    );
    renderDaily(<DailyPlayView mode={"cover"} />);

    await screen.findByText("Answer", { selector: "h2" });
    expect(screen.getByText("daily.ranking.guestWarning.title")).toBeTruthy();
    expect(
      screen.getByText("daily.ranking.guestWarning.description"),
    ).toBeTruthy();
    expect(
      screen
        .getAllByRole("link")
        .filter(
          (link) =>
            link.getAttribute("href") === "/auth?redirectTo=%2Fdaily%2Fcover",
        ),
    ).toHaveLength(2);
  });

  it("explains a guest result imported after signing in does not score", async () => {
    mocks.userId = "user-1";
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue({
      ...won,
      ranking: {
        counted: false,
        pointsEarned: 0,
        bonusEarned: 0,
        weekPoints: 262,
        weekPosition: 5,
        previousWeekPosition: 5,
        pointsToTop100: null,
      },
    } as never);
    renderDaily(<DailyPlayView mode={"cover"} />);

    await screen.findByText("Answer", { selector: "h2" });
    expect(screen.queryByText("daily.ranking.guestWarning.title")).toBeNull();
    expect(screen.getByText("daily.ranking.result.imported")).toBeTruthy();
  });

  it("shows the guess input and lives while in progress", async () => {
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
      playResponse() as never,
    );
    const { container } = renderDaily(<DailyPlayView mode={"cover"} />);

    await waitFor(() => expect(container.querySelector("input")).toBeTruthy());
    expect(
      screen.getByRole("navigation", { name: "GameNode Daily" }),
    ).toBeTruthy();
    expect(screen.queryByText("daily.share.title")).toBeNull();
  });
});

describe("daily play analytics", () => {
  it("emits daily_completed when a signed-in guess wins", async () => {
    mocks.userId = "user-1";
    const play = vi
      .spyOn(DailyService, "dailyControllerPlayV1")
      .mockResolvedValueOnce(playResponse() as never)
      .mockResolvedValueOnce(
        playResponse({
          attempts: 2,
          status: DailyPlayResponseDto.status.WON,
          hintAt: null,
        }) as never,
      );
    const { result } = renderPlay();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    act(() => result.current.guess(11));

    await waitFor(() => expect(analyticsEvents).toHaveLength(1));
    expect(play).toHaveBeenCalledTimes(2);
    expect(analyticsEvents[0]).toEqual({
      name: "daily_completed",
      properties: {
        puzzle_id: 1,
        kind: "daily",
        mode: "cover",
        result: "won",
        attempts: 2,
        used_hint: false,
        is_guest: false,
      },
    });
  });

  it("emits daily_completed with is_guest when a guest loses", async () => {
    vi.spyOn(DailyService, "dailyControllerPlayV1")
      .mockResolvedValueOnce(playResponse() as never)
      .mockResolvedValueOnce(
        playResponse({
          attempts: 6,
          status: DailyPlayResponseDto.status.LOST,
        }) as never,
      );
    const { result } = renderPlay();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    act(() => result.current.skip());

    await waitFor(() => expect(analyticsEvents).toHaveLength(1));
    expect(analyticsEvents[0].properties).toMatchObject({
      result: "lost",
      attempts: 6,
      is_guest: true,
    });
  });

  it("marks used_hint when the hint was used before winning", async () => {
    mocks.userId = "user-1";
    vi.spyOn(DailyService, "dailyControllerPlayV1")
      .mockResolvedValueOnce(playResponse() as never)
      .mockResolvedValueOnce(playResponse({ attempts: 0, hintAt: 0 }) as never)
      .mockResolvedValueOnce(
        playResponse({
          attempts: 1,
          hintAt: 0,
          status: DailyPlayResponseDto.status.WON,
        }) as never,
      );
    const { result } = renderPlay();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    act(() => result.current.useHint());
    await waitFor(() => expect(result.current.data?.hintAt).toBe(0));
    expect(analyticsEvents).toHaveLength(0);

    act(() => result.current.guess(11));
    await waitFor(() => expect(analyticsEvents).toHaveLength(1));
    expect(analyticsEvents[0].properties).toMatchObject({
      used_hint: true,
      result: "won",
    });
  });

  it("emits nothing for a mid-game guess", async () => {
    mocks.userId = "user-1";
    vi.spyOn(DailyService, "dailyControllerPlayV1")
      .mockResolvedValueOnce(playResponse() as never)
      .mockResolvedValueOnce(playResponse({ attempts: 1 }) as never);
    const { result } = renderPlay();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    act(() => result.current.guess(10));
    await waitFor(() => expect(result.current.data?.attempts).toBe(1));
    expect(analyticsEvents).toHaveLength(0);
  });

  it("emits nothing when loading an already finished puzzle", async () => {
    mocks.userId = "user-1";
    vi.spyOn(DailyService, "dailyControllerPlayV1").mockResolvedValue(
      playResponse({
        attempts: 2,
        status: DailyPlayResponseDto.status.WON,
      }) as never,
    );
    const { result } = renderPlay();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(analyticsEvents).toHaveLength(0);
  });

  it("emits nothing when a guest play is merged after signing in", async () => {
    mocks.userId = "user-1";
    localStorage.setItem(
      "gamenode-daily-results",
      JSON.stringify({
        1: {
          puzzleId: 1,
          mode: "cover",
          number: 40,
          date: "2026-11-17",
          guesses: [10],
          hintAt: null,
          status: "in_progress",
          attempts: 1,
          finishedAt: null,
          results: ["wrong"],
          kind: "daily",
        },
      }),
    );
    const play = vi
      .spyOn(DailyService, "dailyControllerPlayV1")
      .mockResolvedValueOnce(playResponse() as never)
      .mockResolvedValueOnce(
        playResponse({
          attempts: 2,
          status: DailyPlayResponseDto.status.WON,
        }) as never,
      );
    const { result } = renderPlay();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(play).toHaveBeenCalledTimes(2);
    expect(analyticsEvents).toHaveLength(0);
  });

  it("emits nothing when the request fails", async () => {
    mocks.userId = "user-1";
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(DailyService, "dailyControllerPlayV1")
      .mockResolvedValueOnce(playResponse() as never)
      .mockRejectedValueOnce(new Error("network down") as never);
    const { result } = renderPlay();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    act(() => result.current.guess(11));
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(analyticsEvents).toHaveLength(0);
  });
});
