import type { ActivityGroupDto } from "@repo/wrapper/server";
import { describe, expect, it } from "vitest";
import { groupByDay } from "../../../../../packages/ui/src/components/activity/diary/diaryModel";

const group = (id: string, day: string) =>
  ({ id, day, activities: [], totalCount: 1 }) as ActivityGroupDto;

describe("groupByDay", () => {
  it("puts consecutive groups of one day under one heading, across pages", () => {
    const days = groupByDay([
      group("a", "2026-01-02"),
      group("b", "2026-01-02"),
      group("c", "2026-01-01"),
    ]);

    expect(days.map((day) => [day.key, day.groups.map((g) => g.id)])).toEqual([
      ["2026-01-02", ["a", "b"]],
      ["2026-01-01", ["c"]],
    ]);
  });
});
