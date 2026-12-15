import { describe, expect, it } from "vitest";
import { OwnUserConnectionDto, UserPlaytime } from "@repo/wrapper/server";
import {
  getHomeV5HeroPlaytimeHours,
  getHomeV5HeroRowGameIds,
  pickHomeV5HeroFocus,
} from "../../../../../packages/ui/src/components/home/v5/hero/heroFocus";
import {
  isHomeV5SuggestionWindow,
  resolveHomeV5SyncState,
} from "../../../../../packages/ui/src/components/home/v5/hero/heroSync";

const NOW = new Date("2026-12-14T12:00:00.000Z");

function connection(
  overrides: Partial<OwnUserConnectionDto> = {},
): OwnUserConnectionDto {
  const defaults: OwnUserConnectionDto = {
    id: 1,
    type: OwnUserConnectionDto.type.PSN,
    sourceUserId: "psn-1",
    sourceUsername: "player",
    profileUserId: "user-1",
    authStatus: OwnUserConnectionDto.authStatus.CONNECTED,
    isImporterViable: true,
    isImporterWatchViable: false,
    isPlaytimeImportViable: true,
    isAchievementImportViable: true,
    isAutoImportEnabled: false,
    autoImportCollection: null,
    autoImportCollectionId: null,
    lastSyncedAt: "2026-12-14T10:00:00.000Z",
    lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.COMPLETE,
    unprocessedCount: 0,
  };
  return { ...defaults, ...overrides } as OwnUserConnectionDto;
}

describe("home v5 hero focus", () => {
  it("focuses the most recent lastPlayedDate, whatever the row order", () => {
    expect(
      pickHomeV5HeroFocus({
        playtimes: [
          { gameId: 1, lastPlayedDate: "2026-12-01T10:00:00.000Z" },
          { gameId: 2, lastPlayedDate: "2026-12-13T10:00:00.000Z" },
          { gameId: 3, lastPlayedDate: null },
        ],
        libraryPlayingGameId: 9,
        trendingGameId: 10,
      }),
    ).toEqual({ gameId: 2, source: "playtime" });
  });

  it("skips playtime rows without a lastPlayedDate", () => {
    expect(
      pickHomeV5HeroFocus({
        playtimes: [{ gameId: 2, lastPlayedDate: null }],
        libraryPlayingGameId: 9,
        trendingGameId: 10,
      }),
    ).toEqual({ gameId: 9, source: "library" });
  });

  it("falls back to the library's last updated playing game", () => {
    expect(
      pickHomeV5HeroFocus({
        playtimes: [],
        libraryPlayingGameId: 9,
        trendingGameId: 10,
      }),
    ).toEqual({ gameId: 9, source: "library" });
  });

  it("falls back to trending when there is nothing else", () => {
    expect(
      pickHomeV5HeroFocus({
        playtimes: [],
        libraryPlayingGameId: null,
        trendingGameId: 10,
      }),
    ).toEqual({ gameId: 10, source: "trending" });
  });

  it("keeps the recently played row, deduplicated, and falls back to trending", () => {
    expect(getHomeV5HeroRowGameIds([3, 1, 3, 2], [10, 11])).toEqual([3, 1, 2]);
    expect(getHomeV5HeroRowGameIds([], [10, 11])).toEqual([10, 11]);
  });

  it("sums playtime across platforms", () => {
    const rows = [
      { totalPlaytimeSeconds: 3600 },
      { totalPlaytimeSeconds: 1800 },
    ];
    expect(getHomeV5HeroPlaytimeHours(rows)).toBe(2);
    expect(getHomeV5HeroPlaytimeHours([])).toBeNull();
  });
});

describe("home v5 sync state priority", () => {
  const base = {
    lastPlayedDate: "2026-12-13T10:00:00.000Z",
    now: NOW,
  } as const;

  it("shows nothing while connections load or fail", () => {
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: undefined,
        connectionsLoading: true,
      }).kind,
    ).toBe("none");
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [connection()],
        connectionsError: true,
      }).kind,
    ).toBe("none");
  });

  it("1) no store connected wins over everything", () => {
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [
          connection({
            isPlaytimeImportViable: false,
            type: OwnUserConnectionDto.type.STEAM,
          }),
        ],
        playtimeSource: UserPlaytime.source.EMULATOR,
        libraryStatus: "planned",
      }).kind,
    ).toBe("noStore");
  });

  it("2) needs a new login before failed and suggestion", () => {
    const state = resolveHomeV5SyncState({
      ...base,
      connections: [
        connection({
          authStatus: OwnUserConnectionDto.authStatus.REAUTH_REQUIRED,
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
        }),
      ],
      playtimeSource: UserPlaytime.source.PSN,
      libraryStatus: "planned",
    });
    expect(state).toMatchObject({
      kind: "reauth",
      store: OwnUserConnectionDto.type.PSN,
    });
  });

  it("3) failed before the suggestion and up to date", () => {
    const state = resolveHomeV5SyncState({
      ...base,
      connections: [
        connection({
          lastSyncOutcome: OwnUserConnectionDto.lastSyncOutcome.FAILED,
        }),
      ],
      playtimeSource: UserPlaytime.source.PSN,
      libraryStatus: "planned",
    });
    expect(state.kind).toBe("failed");
  });

  it("4) suggests a status for recent sessions imported as planned/dropped", () => {
    const state = resolveHomeV5SyncState({
      ...base,
      connections: [connection()],
      playtimeSource: UserPlaytime.source.PSN,
      libraryStatus: "planned",
      hours: 3,
    });
    expect(state).toEqual({
      kind: "suggestion",
      store: OwnUserConnectionDto.type.PSN,
      status: "planned",
      hours: 3,
    });

    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [connection()],
        playtimeSource: UserPlaytime.source.PSN,
        libraryStatus: "playing",
      }).kind,
    ).toBe("upToDate");

    // "Agora não": dismissed falls through to the next state.
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [connection()],
        playtimeSource: UserPlaytime.source.PSN,
        libraryStatus: "planned",
        suggestionDismissed: true,
      }).kind,
    ).toBe("upToDate");
  });

  it("5) syncing when the store has no lastSyncedAt yet", () => {
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [connection({ lastSyncedAt: null })],
        playtimeSource: UserPlaytime.source.PSN,
        libraryStatus: "playing",
      }),
    ).toEqual({ kind: "syncing", store: OwnUserConnectionDto.type.PSN });
  });

  it("6) up to date when the store synced and did not fail", () => {
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [connection({ type: OwnUserConnectionDto.type.STEAM })],
        playtimeSource: UserPlaytime.source.STEAM,
        libraryStatus: "playing",
      }),
    ).toMatchObject({
      kind: "upToDate",
      store: OwnUserConnectionDto.type.STEAM,
    });
  });

  it("7) manual hours when the source has no store", () => {
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [connection()],
        playtimeSource: UserPlaytime.source.EMULATOR,
        libraryStatus: "playing",
      }).kind,
    ).toBe("manual");
  });

  it("maps nswitch to the nintendo connection", () => {
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [
          connection({
            type: OwnUserConnectionDto.type.NINTENDO,
            lastSyncedAt: null,
          }),
        ],
        playtimeSource: UserPlaytime.source.NSWITCH,
        libraryStatus: "playing",
      }),
    ).toEqual({ kind: "syncing", store: OwnUserConnectionDto.type.NINTENDO });
  });

  it("treats a source store that is not connected as manual hours", () => {
    expect(
      resolveHomeV5SyncState({
        ...base,
        connections: [connection({ type: OwnUserConnectionDto.type.STEAM })],
        playtimeSource: UserPlaytime.source.PSN,
        libraryStatus: "playing",
      }).kind,
    ).toBe("manual");
  });

  it("limits the suggestion to the last 7 days", () => {
    expect(isHomeV5SuggestionWindow("2026-12-08T12:00:00.000Z", NOW)).toBe(
      true,
    );
    expect(isHomeV5SuggestionWindow("2026-12-01T12:00:00.000Z", NOW)).toBe(
      false,
    );
  });
});
