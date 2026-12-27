// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import type { Game, GameReleaseCalendarDayDto } from "@repo/wrapper/server";
import dayjs from "dayjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getCalendarDays,
  ReleaseCalendar,
  useUpcomingReleasesByDay,
} from "../../../../packages/ui/src/components/home/ReleaseCalendar";
import { ReleaseStrip } from "../../../../packages/ui/src/components/home/ReleaseStrip";
import { setupDom } from "./mcp/testUtils";

const state = vi.hoisted(() => ({
  query: {
    data: undefined as { days: GameReleaseCalendarDayDto[] } | undefined,
    isLoading: false,
    isError: false,
  },
  ownEntry: vi.fn(() => ({ data: null })),
  range: [] as string[],
  dayPage: {
    data: undefined as { data: Game[] } | undefined,
    isPending: false,
  },
  dayRequest: vi.fn(),
}));
vi.mock(
  "../../../../packages/ui/src/components/game/hooks/useReleaseCalendar",
  () => ({
    useReleaseCalendar: (from: string, to: string) => {
      state.range = [from, to];
      return state.query;
    },
  }),
);
vi.mock(
  "../../../../packages/ui/src/components/game/hooks/useGamesByCollectionType",
  () => ({
    useGamesByCollectionType: (
      dto: unknown,
      { enabled }: { enabled: boolean },
    ) => {
      if (!enabled) return { data: undefined, isPending: true };
      state.dayRequest(dto);
      return state.dayPage;
    },
  }),
);
vi.mock("../../../../packages/ui/src/components/auth/hooks/useUserId", () => ({
  useUserId: () => undefined,
}));
vi.mock(
  "../../../../packages/ui/src/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId",
  () => ({
    useOwnCollectionEntryForGameId: state.ownEntry,
  }),
);
vi.mock("../../../../packages/ui/src/util", () => ({
  Link: (props: import("react").ComponentProps<"a">) => <a {...props} />,
}));

const game = (id: number) =>
  ({ id, name: `Game ${id}`, summary: `Summary ${id}` }) as Game;
const releases: GameReleaseCalendarDayDto[] = [
  { date: "2026-11-03", count: 2, games: [game(1), game(2)] },
  { date: "2026-11-04", count: 1, games: [game(3)] },
];
const wrapper = ({ children }: import("react").PropsWithChildren) => (
  <I18nProvider language="en">
    <MantineProvider>{children}</MantineProvider>
  </I18nProvider>
);

beforeEach(() => {
  setupDom();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
  state.query = { data: { days: releases }, isLoading: false, isError: false };
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("release calendar", () => {
  it.each([
    ["2026-11-01", "2026-11-01", "2026-12-05"],
    ["2024-02-01", "2024-01-28", "2024-03-02"],
    ["2026-08-01", "2026-07-26", "2026-09-05"],
  ])("covers %s with complete Sunday-first weeks", (month, start, end) => {
    const days = getCalendarDays(dayjs(month));
    expect(days.length % 7).toBe(0);
    expect(days[0].format("YYYY-MM-DD")).toBe(start);
    expect(days.at(-1)?.format("YYYY-MM-DD")).toBe(end);
    expect(days.every((day, index) => day.day() === index % 7)).toBe(true);
    expect(days.filter((day) => day.isSame(month, "month"))).toHaveLength(
      dayjs(month).daysInMonth(),
    );
  });

  it("only asks for the days the strip and this month's grid show", () => {
    const { result } = renderHook(useUpcomingReleasesByDay);
    // strip: Nov 3 + 29 days = Dec 2; grid: the week of Nov 30 ends Sat Dec 5
    expect(state.range).toEqual(["2026-11-03", "2026-12-05"]);
    expect([...result.current.releasesByDay.keys()]).toEqual([
      "2026-11-03",
      "2026-11-04",
    ]);
  });

  it("shows a busy day's full count without hiding the days after it", () => {
    state.query.data = {
      days: [
        {
          date: "2026-11-03",
          count: 1773,
          games: [1, 2, 3, 4, 5].map((id) => game(id)),
        },
        { date: "2026-11-04", count: 1, games: [game(6)] },
      ],
    };
    render(<ReleaseStrip />, { wrapper });
    const strip = within(screen.getByRole("region", { name: "Upcoming" }));
    expect(strip.getByRole("button", { name: "+1770" })).toBeTruthy();
    expect(strip.getAllByRole("link")).toHaveLength(4);
    expect(strip.getByText("Game 6")).toBeTruthy();
  });

  it("pages through the games the calendar response left out", () => {
    state.query.data = {
      days: [{ date: "2026-11-03", count: 45, games: [game(1), game(2)] }],
    };
    state.dayPage = { data: undefined, isPending: true };
    render(<ReleaseCalendar />, { wrapper });
    const agenda = within(
      document.querySelector('[aria-live="polite"]') as HTMLElement,
    );
    expect(state.dayRequest).not.toHaveBeenCalled();

    // backwards from the first game: the last one, on the day's third page
    fireEvent.click(screen.getByRole("button", { name: "Previous game" }));
    expect(state.dayRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        collectionType: "upcoming",
        from: "2026-11-03",
        to: "2026-11-03T23:59:59.999Z",
        offset: 40,
        limit: 20,
      }),
    );
    expect(agenda.getByText("45 / 45")).toBeTruthy();
    expect(agenda.queryByRole("link")).toBeNull();
    expect(agenda.queryByText("Could not load this game.")).toBeNull();

    state.dayPage = {
      data: { data: [41, 42, 43, 44, 45].map((id) => game(id)) },
      isPending: false,
    };
    fireEvent.click(screen.getByRole("button", { name: "Previous game" }));
    expect(agenda.getByRole("link").getAttribute("href")).toBe("/game/44");

    state.dayPage = { data: undefined, isPending: false };
    fireEvent.click(screen.getByRole("button", { name: "Previous game" }));
    expect(agenda.getByText("Could not load this game.")).toBeTruthy();
  });

  it("selects a release day and cycles through that day's games", () => {
    render(<ReleaseCalendar />, { wrapper });
    const agenda = document.querySelector(
      '[aria-live="polite"]',
    ) as HTMLElement;
    expect(within(agenda).getByRole("link").getAttribute("href")).toBe(
      "/game/1",
    );
    fireEvent.click(screen.getByRole("button", { name: "Next game" }));
    expect(within(agenda).getByRole("link").getAttribute("href")).toBe(
      "/game/2",
    );
    fireEvent.click(screen.getByRole("button", { name: "Next game" }));
    expect(within(agenda).getByRole("link").getAttribute("href")).toBe(
      "/game/1",
    );
    fireEvent.click(screen.getByRole("button", { name: "Previous game" }));
    expect(within(agenda).getByRole("link").getAttribute("href")).toBe(
      "/game/2",
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Wednesday, November 4, 1 games/i }),
    );
    expect(within(agenda).getByRole("link").getAttribute("href")).toBe(
      "/game/3",
    );
    expect(screen.queryByRole("button", { name: "Next game" })).toBeNull();
    expect(
      (
        screen.getByRole("button", {
          name: /November 5, 0 games/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it("opens the monthly calendar from the weekly strip without querying a guest's library", async () => {
    render(<ReleaseStrip />, { wrapper });
    const toggle = screen.getByRole("button", { name: "View calendar" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(
      screen
        .getByRole("button", { name: "Hide calendar" })
        .getAttribute("aria-expanded"),
    ).toBe("true");
    expect(
      await screen.findByRole("region", { name: "Release calendar" }),
    ).toBeTruthy();
    expect(state.ownEntry).toHaveBeenCalledWith(1, false);
    fireEvent.click(screen.getByRole("button", { name: "Hide calendar" }));
    expect(
      screen
        .getByRole("button", { name: "View calendar" })
        .getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("handles loading, an empty response and a failed request", () => {
    state.query = { data: undefined, isLoading: true, isError: false };
    const view = render(<ReleaseStrip />, { wrapper });
    expect(screen.getByRole("region", { name: "Upcoming" })).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    state.query = { data: { days: [] }, isLoading: false, isError: false };
    view.rerender(<ReleaseStrip />);
    expect(screen.queryByRole("region")).toBeNull();
    state.query = { data: undefined, isLoading: false, isError: true };
    view.rerender(<ReleaseStrip />);
    expect(screen.queryByRole("region")).toBeNull();
  });
});
