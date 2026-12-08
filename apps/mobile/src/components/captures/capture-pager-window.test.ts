import { describe, expect, it } from "vitest";
import { getPagerWindow } from "../../../../../packages/ui/src/components/captures/viewer/captureViewerUtils";

const items = Array.from({ length: 18 }, (_, index) => `capture-${index}`);
const indexes = (currentIndex: number) =>
  getPagerWindow(items, currentIndex).map(({ index }) => index);

describe("getPagerWindow", () => {
  it("keeps the first dots while near the start", () => {
    expect(indexes(0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(indexes(3)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("slides so the current capture stays centered", () => {
    expect(indexes(9)).toEqual([6, 7, 8, 9, 10, 11, 12]);
  });

  it("stops at the last captures", () => {
    expect(indexes(17)).toEqual([11, 12, 13, 14, 15, 16, 17]);
  });

  it("shows every dot when there are fewer captures than the window", () => {
    expect(
      getPagerWindow(["a", "b", "c"], 2).map(({ index }) => index),
    ).toEqual([0, 1, 2]);
  });
});
