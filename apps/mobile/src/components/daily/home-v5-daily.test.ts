import { describe, expect, it } from "vitest";
import {
  buildDailyCardModel,
  formatDailyCardRemaining,
  selectDailyCardState,
  type DailyCardEntryLike,
} from "../../../../../packages/ui/src/components/home/v5/daily/dailyCardModel";
import {
  getDailyRankingVacantPosition,
  hasPlayedDailyToday,
} from "../../../../../packages/ui/src/components/home/v5/daily/rankingModel";
import type { DailyLocalResult } from "../../../../../packages/ui/src/components/daily/util/toDailyLocalResult";
import { DailyPlayResponseDto } from "../../../../../packages/wrapper/src/server";

const HOUR = 60 * 60 * 1000;

const entries = (
  results: Partial<
    Record<
      "cover" | "artwork" | "keywords" | "specs",
      { status: string; attempts: number }
    >
  > = {},
): DailyCardEntryLike[] =>
  (["cover", "artwork", "keywords", "specs"] as const).map((mode) => ({
    mode,
    maxAttempts: mode === "specs" ? 10 : 6,
    result: results[mode],
  }));

const stateOf = (
  overrides: Partial<Parameters<typeof selectDailyCardState>[0]>,
) =>
  selectDailyCardState({
    signedIn: true,
    entries: entries(),
    streak: 0,
    remainingMs: 10 * HOUR,
    ...overrides,
  });

describe("HomeV5DailyCard state selection", () => {
  it("prefers Concluído over every other state", () => {
    expect(
      stateOf({
        entries: entries({
          cover: { status: "won", attempts: 2 },
          artwork: { status: "lost", attempts: 6 },
          keywords: { status: "won", attempts: 1 },
          specs: { status: "lost", attempts: 10 },
        }),
        streak: 4,
        remainingMs: HOUR,
      }),
    ).toBe("concluido");
  });

  it("shows Sequência em risco only when signed in, with a streak, nothing finished and at most 3h left", () => {
    expect(stateOf({ streak: 7, remainingMs: 3 * HOUR })).toBe(
      "sequenciaEmRisco",
    );
    expect(stateOf({ streak: 7, remainingMs: 3 * HOUR + 1 })).toBe("aJogar");
    expect(stateOf({ streak: 0, remainingMs: 2 * HOUR })).toBe("aJogar");
    expect(stateOf({ signedIn: false, streak: 7, remainingMs: HOUR })).toBe(
      "aJogar",
    );
    expect(
      stateOf({
        streak: 7,
        remainingMs: HOUR,
        entries: entries({ cover: { status: "won", attempts: 3 } }),
      }),
    ).toBe("emAndamento");
  });

  it("counts a started puzzle only once it has an attempt", () => {
    expect(
      stateOf({
        entries: entries({ cover: { status: "in_progress", attempts: 0 } }),
      }),
    ).toBe("aJogar");
    expect(
      stateOf({
        entries: entries({ cover: { status: "in_progress", attempts: 1 } }),
      }),
    ).toBe("emAndamento");
  });

  it("uses Em andamento when some puzzles remain, and A jogar otherwise", () => {
    expect(
      stateOf({
        entries: entries({ cover: { status: "won", attempts: 2 } }),
      }),
    ).toBe("emAndamento");
    expect(stateOf({})).toBe("aJogar");
  });

  it("uses Visitante jogou for guests with a finished puzzle today", () => {
    expect(
      stateOf({
        signedIn: false,
        entries: entries({ artwork: { status: "lost", attempts: 6 } }),
      }),
    ).toBe("visitanteJogou");
    expect(
      stateOf({
        signedIn: false,
        entries: entries({
          cover: { status: "won", attempts: 2 },
          artwork: { status: "won", attempts: 1 },
          keywords: { status: "won", attempts: 1 },
          specs: { status: "won", attempts: 1 },
        }),
      }),
    ).toBe("visitanteJogou");
    expect(
      stateOf({
        signedIn: false,
        entries: entries({ cover: { status: "in_progress", attempts: 1 } }),
      }),
    ).toBe("emAndamento");
  });

  it("returns null without today's puzzles", () => {
    expect(stateOf({ entries: [] })).toBeNull();
  });
});

describe("buildDailyCardModel", () => {
  it("marks solved, failed, current and available tiles in Em andamento", () => {
    const model = buildDailyCardModel({
      signedIn: true,
      entries: entries({
        cover: { status: "won", attempts: 2 },
        artwork: { status: "lost", attempts: 4 },
      }),
      streak: 7,
      remainingMs: 5 * HOUR,
    });

    expect(model?.state).toBe("emAndamento");
    expect(model?.finishedCount).toBe(2);
    expect(model?.missingCount).toBe(2);
    expect(model?.currentMode).toBe("keywords");
    expect(model?.lastFinished).toEqual({ mode: "artwork", won: false });
    expect(
      model?.modes.map((tile) => [
        tile.mode,
        tile.presentation,
        tile.status.kind,
      ]),
    ).toEqual([
      ["cover", "solved", "attempts"],
      ["artwork", "failed", "attempts"],
      ["keywords", "current", "now"],
      ["specs", "available", "toPlay"],
    ]);
    expect(model?.modes[0].status).toEqual({
      kind: "attempts",
      attempts: 2,
      maxAttempts: 6,
    });
    expect(model?.modes[1].status).toEqual({
      kind: "attempts",
      attempts: 4,
      maxAttempts: 6,
    });
  });

  it("shows lives on A jogar tiles and highlights the cover", () => {
    const model = buildDailyCardModel({
      signedIn: true,
      entries: entries(),
      streak: 0,
      remainingMs: 9 * HOUR,
    });

    expect(model?.state).toBe("aJogar");
    expect(model?.currentMode).toBe("cover");
    expect(model?.modes[0]).toMatchObject({
      presentation: "current",
      status: { kind: "lives", maxAttempts: 6 },
    });
    expect(model?.modes[3]).toMatchObject({
      presentation: "available",
      status: { kind: "lives", maxAttempts: 10 },
    });
  });

  it("shows Agora/A jogar on Sequência em risco tiles", () => {
    const model = buildDailyCardModel({
      signedIn: true,
      entries: entries(),
      streak: 7,
      remainingMs: 2 * HOUR,
    });

    expect(model?.state).toBe("sequenciaEmRisco");
    expect(model?.modes[0]).toMatchObject({
      presentation: "current",
      status: { kind: "now" },
    });
    expect(model?.modes[1]).toMatchObject({
      presentation: "available",
      status: { kind: "toPlay" },
    });
  });

  it("has no current mode when Concluído", () => {
    const model = buildDailyCardModel({
      signedIn: true,
      entries: entries({
        cover: { status: "won", attempts: 2 },
        artwork: { status: "lost", attempts: 6 },
        keywords: { status: "won", attempts: 1 },
        specs: { status: "won", attempts: 5 },
      }),
      streak: 8,
      remainingMs: 5 * HOUR,
    });

    expect(model?.state).toBe("concluido");
    expect(model?.currentMode).toBeNull();
    expect(model?.nextUnfinishedMode).toBeNull();
    expect(model?.missingCount).toBe(0);
  });

  it("highlights the next unfinished mode in Visitante jogou", () => {
    const model = buildDailyCardModel({
      signedIn: false,
      entries: entries({ cover: { status: "won", attempts: 3 } }),
      streak: 1,
      remainingMs: 9 * HOUR,
    });

    expect(model?.state).toBe("visitanteJogou");
    expect(model?.lastFinished).toEqual({ mode: "cover", won: true });
    expect(model?.modes[0]).toMatchObject({
      presentation: "solved",
      status: { kind: "attempts", attempts: 3, maxAttempts: 6 },
    });
    expect(model?.modes[1]).toMatchObject({
      presentation: "current",
      status: { kind: "toPlay" },
    });
    expect(model?.modes[2]).toMatchObject({
      presentation: "available",
      status: { kind: "toPlay" },
    });
  });
});

describe("formatDailyCardRemaining", () => {
  it("uses min for the minutes, as in the Figma copy", () => {
    expect(formatDailyCardRemaining("5h 12m")).toBe("5h 12min");
    expect(formatDailyCardRemaining("32m")).toBe("32min");
    expect(formatDailyCardRemaining("3d 14h")).toBe("3d 14h");
    expect(formatDailyCardRemaining(undefined)).toBeUndefined();
  });
});

describe("getDailyRankingVacantPosition", () => {
  it("numbers 4 only for 3 players, totalPlayers + 1 below that and nothing above 3", () => {
    expect(getDailyRankingVacantPosition(undefined)).toBeUndefined();
    expect(getDailyRankingVacantPosition(0)).toBe(1);
    expect(getDailyRankingVacantPosition(1)).toBe(2);
    expect(getDailyRankingVacantPosition(2)).toBe(3);
    expect(getDailyRankingVacantPosition(3)).toBe(4);
    expect(getDailyRankingVacantPosition(4)).toBeUndefined();
    expect(getDailyRankingVacantPosition(120)).toBeUndefined();
  });
});

const localResult = (
  overrides: Partial<DailyLocalResult> = {},
): DailyLocalResult => ({
  puzzleId: 1,
  mode: DailyPlayResponseDto.mode.COVER,
  number: 42,
  date: "2026-11-17",
  guesses: [],
  hintAt: null,
  status: DailyPlayResponseDto.status.IN_PROGRESS,
  attempts: 0,
  finishedAt: null,
  results: [],
  ...overrides,
});

describe("hasPlayedDailyToday", () => {
  const today = "2026-11-17";

  it("is true only for a daily puzzle finished today on this device", () => {
    expect(
      hasPlayedDailyToday(
        {
          1: localResult({
            status: DailyPlayResponseDto.status.WON,
            attempts: 3,
            results: ["correct"],
          }),
        },
        today,
      ),
    ).toBe(true);
    expect(
      hasPlayedDailyToday(
        {
          1: localResult({
            status: DailyPlayResponseDto.status.LOST,
            attempts: 6,
          }),
        },
        today,
      ),
    ).toBe(true);
    expect(
      hasPlayedDailyToday(
        {
          1: localResult({
            status: DailyPlayResponseDto.status.IN_PROGRESS,
            attempts: 2,
          }),
        },
        today,
      ),
    ).toBe(false);
    expect(
      hasPlayedDailyToday(
        {
          1: localResult({
            status: DailyPlayResponseDto.status.WON,
            date: "2026-11-16",
          }),
        },
        today,
      ),
    ).toBe(false);
    expect(
      hasPlayedDailyToday(
        {
          1: localResult({
            status: DailyPlayResponseDto.status.WON,
            kind: "weekly",
          }),
        },
        today,
      ),
    ).toBe(false);
  });
});
