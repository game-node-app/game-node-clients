import dayjs from "dayjs";
import { describe, expect, it } from "vitest";
import {
  ActivityResponseDto as Activity,
  CollectionEntry,
  type Game,
} from "@repo/wrapper/server";
import {
  getHomeV5ActivityTime,
  groupHomeV5Activities,
} from "../../../../../packages/ui/src/components/home/v5/rails/activityModel";
import {
  formatHomeV5ReleaseMonth,
  getHomeV5WeekReleases,
} from "../../../../../packages/ui/src/components/home/v5/rails/releasesModel";
import {
  getHomeV5BlogCategory,
  getHomeV5ReadingMinutes,
} from "../../../../../packages/ui/src/components/home/v5/rails/blogModel";

const profile = (username: string) =>
  ({
    userId: `user-${username}`,
    username,
    avatar: null,
  }) as never;

function activity(
  id: string,
  overrides: Partial<Activity> & {
    username?: string;
    gameName?: string;
    gameId?: number;
  } = {},
): Activity {
  const { username = "Ana", gameName, gameId, ...rest } = overrides;
  const profileUserId = rest.profileUserId ?? `user-${username}`;
  return {
    id,
    type: Activity.type.COLLECTION_ENTRY,
    profile: profile(username),
    profileUserId,
    game:
      gameId != null
        ? ({ id: gameId, name: gameName ?? `Game ${gameId}` } as Game)
        : null,
    collectionEntry: {
      id: `entry-${id}`,
      gameId: gameId ?? 1,
      status: CollectionEntry.status.PLANNED,
    } as never,
    collection: null,
    review: null,
    userFollow: null,
    post: null,
    obtainedGameAchievementActivity: null,
    obtainedAchievement: null,
    createdAt: "2026-12-14T12:00:00.000Z",
    ...rest,
  } as Activity;
}

const game = (id: number, name = `Game ${id}`) =>
  ({ id, name, platforms: [{ abbreviation: "PC" }] }) as Game;

describe("home v5 activity grouping", () => {
  it("collapses consecutive activities of the same person, type and game", () => {
    const rows = groupHomeV5Activities([
      activity("a", { username: "Ana", gameId: 1 }),
      activity("b", { username: "Ana", gameId: 1 }),
      activity("c", { username: "Ana", gameId: 1 }),
      activity("d", { username: "Luna", gameId: 2 }),
    ]);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      id: "a",
      username: "Ana",
      gameId: 1,
      count: 3,
      type: Activity.type.COLLECTION_ENTRY,
    });
    expect(rows[1]).toMatchObject({
      id: "d",
      username: "Luna",
      gameId: 2,
      count: 1,
    });
  });

  it("does not merge across a different person, type, game or an interleaved row", () => {
    const rows = groupHomeV5Activities(
      [
        activity("a", { username: "Ana", gameId: 1 }),
        activity("b", { username: "Ana", gameId: 2 }),
        activity("c", { username: "Ana", gameId: 1 }),
        activity("d", {
          username: "Ana",
          gameId: 1,
          type: Activity.type.REVIEW,
        }),
        activity("e", { username: "Luna", gameId: 1 }),
        activity("f", { username: "Ana", gameId: 1 }),
      ],
      10,
    );

    expect(rows).toHaveLength(6);
    expect(rows.every((row) => row.count === 1)).toBe(true);
  });

  it("caps the result to four rows after grouping", () => {
    const items = Array.from({ length: 10 }, (_, index) =>
      activity(`a-${index}`, {
        username: `user${index}`,
        gameId: index + 1,
      }),
    );

    expect(groupHomeV5Activities(items)).toHaveLength(4);
    expect(groupHomeV5Activities(items, 2)).toHaveLength(2);
    expect(groupHomeV5Activities(items, 0)).toEqual([]);
  });

  it("sums obtained achievements and keeps completion flags when merging", () => {
    const obtained = (id: string, total: number, all = false) =>
      activity(id, {
        username: "Luna",
        gameId: 3,
        type: Activity.type.OBTAINED_GAME_ACHIEVEMENT,
        obtainedGameAchievementActivity: {
          totalObtained: total,
          hasCompletedAllAchievements: all,
          hasObtainedPlatinumTrophy: false,
        } as never,
      });

    const rows = groupHomeV5Activities([
      obtained("a", 2),
      obtained("b", 4, true),
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      count: 2,
      achievementTotal: 6,
      completedAllAchievements: true,
      obtainedPlatinumTrophy: false,
    });
  });

  it("formats short relative times", () => {
    const now = new Date("2026-12-14T12:00:00.000Z");
    expect(
      getHomeV5ActivityTime("2026-12-14T11:59:40.000Z", now),
    ).toEqual({ kind: "now" });
    expect(
      getHomeV5ActivityTime("2026-12-14T11:42:00.000Z", now),
    ).toEqual({ kind: "minutes", count: 18 });
    expect(
      getHomeV5ActivityTime("2026-12-14T10:00:00.000Z", now),
    ).toEqual({ kind: "hours", count: 2 });
    expect(
      getHomeV5ActivityTime("2026-12-11T12:00:00.000Z", now),
    ).toEqual({ kind: "days", count: 3 });
  });
});

describe("home v5 week releases", () => {
  const today = dayjs("2026-12-14"); // Monday

  it("keeps only the current week, ordered by date, capped to three items", () => {
    const gamesByDay = new Map<string, Game[]>([
      ["2026-12-13", [game(1)]], // previous week
      ["2026-12-14", [game(2), game(3)]],
      ["2026-12-15", [game(4)]],
      ["2026-12-16", [game(5)]],
      ["2026-12-19", [game(6)]], // Saturday, last day of the week
      ["2026-12-20", [game(7)]], // next week (Sunday first)
    ]);

    const releases = getHomeV5WeekReleases(gamesByDay, { today });

    expect(releases.map(({ dateKey, game }) => [dateKey, game.id])).toEqual([
      ["2026-12-14", 2],
      ["2026-12-14", 3],
      ["2026-12-15", 4],
    ]);
  });

  it("stops at the end of the week and includes the whole week from a Sunday", () => {
    const gamesByDay = new Map<string, Game[]>([
      ["2026-12-14", [game(1)]],
      ["2026-12-19", [game(2)]],
      ["2026-12-20", [game(3)]],
    ]);
    expect(
      getHomeV5WeekReleases(gamesByDay, { today, limit: 10 }).map(
        ({ game }) => game.id,
      ),
    ).toEqual([1, 2]);

    const sunday = dayjs("2026-12-20");
    const nextWeek = new Map<string, Game[]>([
      ["2026-12-20", [game(4)]],
      ["2026-12-21", [game(5)]],
      ["2026-12-26", [game(6)]],
      ["2026-12-27", [game(7)]],
    ]);
    expect(
      getHomeV5WeekReleases(nextWeek, { today: sunday, limit: 10 }).map(
        ({ game }) => game.id,
      ),
    ).toEqual([4, 5, 6]);
  });

  it("returns an empty list when the week has no releases", () => {
    const gamesByDay = new Map<string, Game[]>([
      ["2026-12-21", [game(1)]],
    ]);
    expect(getHomeV5WeekReleases(gamesByDay, { today })).toEqual([]);
    expect(getHomeV5WeekReleases(new Map(), { today, limit: 3 })).toEqual([]);
  });

  it("formats the date block month in the locale", () => {
    expect(formatHomeV5ReleaseMonth("2026-12-14", "pt-BR")).toBe("dez");
    expect(formatHomeV5ReleaseMonth("2026-12-14", "en")).toBe("Dec");
  });
});

describe("home v5 blog rail model", () => {
  it("estimates reading minutes from the post body", () => {
    const words = (count: number) =>
      Array.from({ length: count }, () => "word").join(" ");
    expect(getHomeV5ReadingMinutes(`<p>${words(200)}</p>`)).toBe(1);
    expect(getHomeV5ReadingMinutes(`<p>${words(201)}</p>`)).toBe(2);
    expect(getHomeV5ReadingMinutes(null)).toBe(1);
  });

  it("uses the first tag name as the category label", () => {
    expect(
      getHomeV5BlogCategory({
        tags: [
          { id: "devlog", name: "Devlog" },
          { id: "news", name: "News" },
        ],
      }),
    ).toBe("Devlog");
    expect(getHomeV5BlogCategory({ tags: [] })).toBeUndefined();
  });
});
