import { describe, expect, it } from "vitest";
import { shuffleOrigins } from "../../../../../packages/ui/src/components/daily/word-search/wordSearchShuffle";

describe("shuffleOrigins", () => {
  it("moves every letter that is free to move, once each", () => {
    const origins = shuffleOrigins("ABCDE", "ACBEZ", new Set([0]));

    expect(origins[0]).toBe(0);
    expect([...origins].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(origins.slice(1).every((from, i) => from !== i + 1)).toBe(true);
    // the same letters are reused where they can be
    expect(origins.slice(1, 4)).toEqual([2, 1, 4]);
  });
});
