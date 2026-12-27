// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  DailyService,
  type DailyWordSearchPlayRequestDto,
} from "@repo/wrapper/server";
import { DailyWordSearchView } from "../../../../../packages/ui/src/components/daily/word-search/DailyWordSearchView";
import { wordSearchLine } from "../../../../../packages/ui/src/components/daily/word-search/wordSearchLine";
import {
  formatDailyTime,
  wordSearchTimeBucket,
} from "../../../../../packages/ui/src/components/daily/util/wordSearchTime";
import {
  renderDaily,
  stubMatchMedia,
  TEST_TODAY,
  todayResponse,
} from "./dailyTestUtils";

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
// The difficulty switch measures itself; jsdom has no observer.
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

/** A 4x4 board with a word across the first row and one down the first column. */
const WORDS = [
  {
    gameId: 1,
    name: "Doom",
    letters: "DOOM",
    cells: [0, 1, 2, 3],
    coverUrl: "https://images.igdb.com/doom.jpg",
  },
  { gameId: 2, name: "Dusk", letters: "DUSK", cells: [0, 4, 8, 12] },
];
const ROWS = ["DOOM", "UAAA", "SAAA", "KAAA"];
const STARTED_AT = `${TEST_TODAY}T12:00:00.000Z`;

/** Answers like the server does for a guest: everything is in the request. */
const play = (body: DailyWordSearchPlayRequestDto) => {
  const started = !!(body.start || body.startedAt || body.paths?.length);
  const found = WORDS.filter((word) =>
    body.paths?.some(
      (path) =>
        path.join() === word.cells.join() ||
        [...path].reverse().join() === word.cells.join(),
    ),
  );
  const won = found.length === WORDS.length;
  return {
    puzzleId: 5,
    number: 40,
    date: TEST_TODAY,
    mode: "word-search",
    difficulty: started ? "medium" : null,
    maxAttempts: WORDS.length,
    attempts: won ? 75 : found.length,
    status: won ? "won" : "in_progress",
    theme: null,
    size: 4,
    rows: started ? ROWS : [],
    words: started
      ? WORDS.map(({ cells, ...word }) => ({
          ...word,
          length: cells.length,
          ...(found.some((item) => item.gameId === word.gameId) && { cells }),
        }))
      : [],
    startedAt: started ? STARTED_AT : null,
    finishedAt: won ? `${TEST_TODAY}T12:01:15.000Z` : null,
  };
};

describe("wordSearchLine", () => {
  it("returns straight and diagonal lines only", () => {
    expect(wordSearchLine(0, 2, 4)).toEqual([0, 1, 2]);
    expect(wordSearchLine(12, 3, 4)).toEqual([12, 9, 6, 3]);
    expect(wordSearchLine(0, 6, 4)).toBeUndefined();
  });
});

describe("word search time", () => {
  it("formats and ranks seconds", () => {
    expect(formatDailyTime(75)).toBe("1:15");
    expect([60, 61, 300, 301].map(wordSearchTimeBucket)).toEqual([1, 2, 5, 6]);
  });
});

describe("DailyWordSearchView", () => {
  it("starts on demand and keeps a guest's time once every word is found", async () => {
    const today = vi
      .spyOn(DailyService, "dailyControllerFindTodayV1")
      .mockResolvedValue(
        // A reset in the past would refetch everything mid-test.
        todayResponse({ nextResetAt: "2999-01-01T03:00:00.000Z" }) as never,
      );
    const request = vi
      .spyOn(DailyService, "dailyControllerPlayWordSearchV1")
      .mockImplementation(((_id: number, body: DailyWordSearchPlayRequestDto) =>
        Promise.resolve(play(body))) as never);
    renderDaily(<DailyWordSearchView />);

    await screen.findByText("daily.wordSearch.start");
    fireEvent.click(await screen.findByText("daily.wordSearch.start"));
    await screen.findByText("daily.wordSearch.found:0,2");
    const cells = screen
      .getAllByRole("button")
      .filter((button) => button.dataset.cell);

    const loads = today.mock.calls.length;
    // Picked backwards: still the same word.
    fireEvent.click(cells[3]);
    fireEvent.click(cells[0]);
    await screen.findByText("daily.wordSearch.found:1,2");
    expect(
      document.querySelector('img[src="https://images.igdb.com/doom.jpg"]'),
    ).not.toBeNull();
    // The day's list reloads on starting and finishing, not on each word.
    expect(today).toHaveBeenCalledTimes(loads);
    fireEvent.click(cells[0]);
    fireEvent.click(cells[12]);

    await screen.findByText("daily.wordSearch.done:1:15");
    await waitFor(() => expect(today).toHaveBeenCalledTimes(loads + 1));
    expect(request).toHaveBeenCalledTimes(4);
    expect(request.mock.calls[1][1]).toEqual({
      start: true,
      difficulty: "medium",
    });
    const stored = Object.values(localStorage).join();
    expect(stored).toContain('"attempts":75');
    expect(stored).toContain('"status":"won"');
    expect(stored).toContain('"difficulty":"medium"');
  });
});
