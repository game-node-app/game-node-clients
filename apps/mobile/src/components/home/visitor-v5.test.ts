import { expect, it } from "vitest";
import {
  buildStreakWeek,
  resolveVisitorDailyState,
} from "../../../../../packages/ui/src/components/home/v5/visitor/visitorDailyState";
import { firstVisitProgress } from "../../../../../packages/ui/src/components/home/v5/first-visit/firstVisitProgress";
import type { DailyLocalResult } from "../../../../../packages/ui/src/components/daily/util/toDailyLocalResult";
import { DailyPlayResponseDto } from "../../../../../packages/wrapper/src/server";

const STATUS = DailyPlayResponseDto.status;
const MODE = DailyPlayResponseDto.mode;

const localResult = (
  puzzleId: number,
  date: string,
  status: DailyLocalResult["status"],
  finishedAt: string | null = `${date}T12:00:00Z`,
  mode: DailyLocalResult["mode"] = MODE.COVER,
): DailyLocalResult => ({
  puzzleId,
  mode,
  number: 42,
  date,
  guesses: [],
  hintAt: null,
  status,
  attempts: status === STATUS.WON ? 3 : status === STATUS.LOST ? 6 : 1,
  finishedAt,
  results: [],
});

it("stays idle until a puzzle of today is finished on this device", () => {
  const today = "2026-12-14";
  expect(resolveVisitorDailyState([], today).outcome).toBe("idle");
  expect(
    resolveVisitorDailyState(
      [localResult(1, today, STATUS.IN_PROGRESS, null)],
      today,
    ).outcome,
  ).toBe("idle");
  // A finished puzzle from yesterday does not turn today into a result day.
  expect(
    resolveVisitorDailyState(
      [localResult(1, "2026-12-13", STATUS.WON, "2026-12-13T12:00:00Z")],
      today,
    ).outcome,
  ).toBe("idle");
});

it("picks the hit or miss title variant from the last finished puzzle of today", () => {
  const today = "2026-12-14";
  const won = resolveVisitorDailyState(
    [localResult(1, today, STATUS.WON, `${today}T12:00:00Z`)],
    today,
  );
  expect(won.outcome).toBe("won");
  expect(won.day).toBe(1);

  const lost = resolveVisitorDailyState(
    [localResult(1, today, STATUS.LOST, `${today}T12:00:00Z`)],
    today,
  );
  expect(lost.outcome).toBe("lost");
  expect(lost.day).toBe(1);

  // Two modes finished today: the latest one decides the copy.
  const both = resolveVisitorDailyState(
    [
      localResult(1, today, STATUS.WON, `${today}T12:00:00Z`),
      localResult(2, today, STATUS.LOST, `${today}T15:00:00Z`, MODE.ARTWORK),
    ],
    today,
  );
  expect(both.outcome).toBe("lost");
  expect(both.lastFinished?.puzzleId).toBe(2);
  expect(both.day).toBe(1);
});

it("counts consecutive played days, won or lost, for the day number", () => {
  const today = "2026-12-14";
  const state = resolveVisitorDailyState(
    [
      localResult(10, "2026-12-12", STATUS.LOST, "2026-12-12T12:00:00Z"),
      localResult(11, "2026-12-13", STATUS.WON, "2026-12-13T12:00:00Z"),
      localResult(12, today, STATUS.WON, `${today}T12:00:00Z`),
    ],
    today,
  );
  expect(state.day).toBe(3);
});

it("draws the Monday-to-Sunday week around today with today marked", () => {
  const monday = buildStreakWeek("2026-12-14");
  expect(monday.map((day) => day.weekday)).toEqual([
    "mon",
    "tue",
    "wed",
    "thu",
    "fri",
    "sat",
    "sun",
  ]);
  expect(monday.map((day) => day.key)).toEqual([
    "2026-12-14",
    "2026-12-15",
    "2026-12-16",
    "2026-12-17",
    "2026-12-18",
    "2026-12-19",
    "2026-12-20",
  ]);
  expect(monday.filter((day) => day.isToday).map((day) => day.key)).toEqual([
    "2026-12-14",
  ]);

  const sunday = buildStreakWeek("2026-12-20");
  expect(sunday[0]?.key).toBe("2026-12-14");
  expect(sunday[6]?.isToday).toBe(true);

  const wednesday = buildStreakWeek("2026-12-16");
  expect(wednesday[2]?.weekday).toBe("wed");
  expect(wednesday[2]?.isToday).toBe(true);
  expect(wednesday[0]?.key).toBe("2026-12-14");
});

it("counts the whole shelf, including imports, capped at the 5-game goal", () => {
  expect(firstVisitProgress(undefined)).toEqual({
    marked: 0,
    total: 5,
    segments: [false, false, false, false, false],
  });
  expect(firstVisitProgress(2)).toEqual({
    marked: 2,
    total: 5,
    segments: [true, true, false, false, false],
  });
  // Imported games push the shelf past the goal: the bar stays full.
  expect(firstVisitProgress(7)).toEqual({
    marked: 5,
    total: 5,
    segments: [true, true, true, true, true],
  });
  expect(firstVisitProgress(-1).marked).toBe(0);
});
