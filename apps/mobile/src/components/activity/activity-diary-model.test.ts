import { ActivityResponseDto as Activity } from "@repo/wrapper/server";
import { describe, expect, it } from "vitest";
import { buildActivityDiary } from "../../../../../packages/ui/src/components/activity/diary/diaryModel";

const activity = (
  id: string,
  type: Activity.type,
  createdAt: Date,
  gameId?: number,
  profileUserId = "u1",
) =>
  ({
    id,
    type,
    profileUserId,
    createdAt: createdAt.toISOString(),
    game: gameId ? { id: gameId } : null,
  }) as unknown as Activity;

const day = (date: number, hour: number) => new Date(2026, 0, date, hour);

describe("buildActivityDiary", () => {
  it("merges consecutive achievements of a person and game within a day", () => {
    const { OBTAINED_GAME_ACHIEVEMENT: obtained } = Activity.type;
    const days = buildActivityDiary([
      activity("a", obtained, day(2, 12), 1),
      activity("b", obtained, day(2, 11), 1),
      activity("c", obtained, day(2, 10), 2),
      activity("d", obtained, day(1, 23), 2),
    ]);

    expect(days.map((d) => d.key)).toEqual(["2026-01-02", "2026-01-01"]);
    expect(days[0].groups.map((g) => g.activities.map((a) => a.id))).toEqual([
      ["a", "b"],
      ["c"],
    ]);
    expect(days[1].groups.map((g) => g.id)).toEqual(["d"]);
  });

  it("never merges reviews or different people", () => {
    const { REVIEW, ACHIEVEMENT_UNLOCKED } = Activity.type;
    const [only] = buildActivityDiary([
      activity("a", REVIEW, day(2, 12), 1),
      activity("b", REVIEW, day(2, 11), 1),
      activity("c", ACHIEVEMENT_UNLOCKED, day(2, 10)),
      activity("d", ACHIEVEMENT_UNLOCKED, day(2, 9), undefined, "u2"),
    ]);

    expect(only.groups.map((g) => g.id)).toEqual(["a", "b", "c", "d"]);
  });
});
