// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { toSheetBreakpoints } from "./IonModalWrapper";

describe("toSheetBreakpoints", () => {
  it("adds the dismiss breakpoint Ionic requires", () => {
    expect(toSheetBreakpoints([0.9, 1])).toEqual([0, 0.9, 1]);
  });

  it("leaves a missing or already dismissible list untouched", () => {
    expect(toSheetBreakpoints(undefined)).toBeUndefined();

    const breakpoints = [0, 0.5, 1];
    expect(toSheetBreakpoints(breakpoints)).toBe(breakpoints);
  });
});
