import { describe, expect, it } from "vitest";
import {
  V5_LARGE_QUERY,
  V5_ULTRAWIDE_QUERY,
  V5_WIDE_LIMITS,
  V5_WIDE_QUERY,
  resolveV5WideTier,
  type V5WideTier,
} from "../../../../../packages/ui/src/components/home/v5/shared/wideTier";

describe("Home V5 wide tier", () => {
  it("uses the 92em/120em/160em width queries", () => {
    expect(V5_LARGE_QUERY).toBe("(min-width: 92em)");
    expect(V5_WIDE_QUERY).toBe("(min-width: 120em)");
    expect(V5_ULTRAWIDE_QUERY).toBe("(min-width: 160em)");
  });

  it("resolves the tier, with the widest match winning", () => {
    expect(resolveV5WideTier(false, false, false)).toBe("base");
    expect(resolveV5WideTier(true, false, false)).toBe("large");
    expect(resolveV5WideTier(false, true, false)).toBe("wide");
    expect(resolveV5WideTier(true, true, false)).toBe("wide");
    expect(resolveV5WideTier(false, false, true)).toBe("ultrawide");
    expect(resolveV5WideTier(true, false, true)).toBe("ultrawide");
    expect(resolveV5WideTier(true, true, true)).toBe("ultrawide");
  });

  it("defines the large tier limits", () => {
    expect(V5_WIDE_LIMITS.large).toEqual({
      heroCovers: 10,
      visitorCovers: 8,
      firstVisitCovers: 10,
      trendingCovers: 4,
      captures: 3,
      reviews: 4,
      blogPosts: 2,
      activityRows: 16,
      activityFetch: 30,
    });
  });

  it("shows 7, 10, 12 and 14 first-visit covers across the tiers", () => {
    const tiers: V5WideTier[] = ["base", "large", "wide", "ultrawide"];
    expect(tiers.map((tier) => V5_WIDE_LIMITS[tier].firstVisitCovers)).toEqual([
      7, 10, 12, 14,
    ]);
  });

  it("never shrinks a limit as the width grows", () => {
    const tiers: V5WideTier[] = ["base", "large", "wide", "ultrawide"];
    for (let index = 1; index < tiers.length; index++) {
      const previous = V5_WIDE_LIMITS[tiers[index - 1]];
      const next = V5_WIDE_LIMITS[tiers[index]];
      for (const key of Object.keys(previous) as (keyof typeof previous)[]) {
        expect(next[key]).toBeGreaterThanOrEqual(previous[key]);
      }
    }
  });
});
