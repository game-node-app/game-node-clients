import { describe, expect, it } from "vitest";
import { resolveSwipeIndex } from "../../../../../packages/ui/src/components/captures/feed/useSwipeCarousel";

describe("feed carousel swipe", () => {
  it("moves on a long drag or a quick flick", () => {
    expect(resolveSwipeIndex(1, 3, -150, 400, 800)).toBe(2);
    expect(resolveSwipeIndex(1, 3, 40, 400, 60)).toBe(0);
  });

  it("settles back after a short slow drag", () => {
    expect(resolveSwipeIndex(1, 3, -60, 400, 800)).toBe(1);
  });

  it("stops at the first and last photo", () => {
    expect(resolveSwipeIndex(0, 3, 200, 400, 100)).toBe(0);
    expect(resolveSwipeIndex(2, 3, -200, 400, 100)).toBe(2);
  });
});
