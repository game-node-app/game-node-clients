import { describe, expect, it } from "vitest";
import {
  chunkHomeV5CaptureColumns,
  extractHomeV5ReviewExcerpt,
  formatHomeV5CaptureMeta,
  formatHomeV5Score,
  getHomeV5StarStates,
  pickHomeV5Trending,
} from "../../../../../packages/ui/src/components/home/v5/main/mainModel";

describe("Home V5 main-column model", () => {
  it("formats the review score with the language separator", () => {
    expect(formatHomeV5Score(4.9, "pt-BR")).toBe("4,9");
    expect(formatHomeV5Score(4.9, "en")).toBe("4.9");
    expect(formatHomeV5Score(5, "pt-BR")).toBe("5,0");
    expect(formatHomeV5Score(0, "en")).toBeNull();
    expect(formatHomeV5Score(undefined, "en")).toBeNull();
    expect(formatHomeV5Score(Number.NaN, "en")).toBeNull();
  });

  it("maps a 0-5 rating to five rounded star states", () => {
    expect(getHomeV5StarStates(5)).toEqual([true, true, true, true, true]);
    expect(getHomeV5StarStates(4.2)).toEqual([true, true, true, true, false]);
    expect(getHomeV5StarStates(4.5)).toEqual([true, true, true, true, true]);
    expect(getHomeV5StarStates(0)).toEqual([false, false, false, false, false]);
    expect(getHomeV5StarStates(9)).toEqual([true, true, true, true, true]);
    expect(getHomeV5StarStates(Number.NaN)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it("extracts a plain-text excerpt from review HTML", () => {
    expect(
      extractHomeV5ReviewExcerpt(
        "<p>Nenhum outro <strong>jogo</strong> transforma</p><p>caminhar em algo.</p>",
      ),
    ).toBe("Nenhum outro jogo transforma caminhar em algo.");
    expect(extractHomeV5ReviewExcerpt("<p>One</p><p>Two</p>")).toBe("One Two");
    expect(
      extractHomeV5ReviewExcerpt(
        '<p>One</p><div data-review-captures="cap-1"></div><p>Two</p>',
      ),
    ).toBe("One Two");
    expect(
      extractHomeV5ReviewExcerpt(
        '<div data-review-captures="cap-1,cap-2"></div>',
      ),
    ).toBe("");
    expect(extractHomeV5ReviewExcerpt(null)).toBe("");
    expect(extractHomeV5ReviewExcerpt("  ")).toBe("");
  });

  it("formats the capture byline", () => {
    expect(formatHomeV5CaptureMeta("rust", "Hollow Knight")).toBe(
      "@rust · Hollow Knight",
    );
    expect(formatHomeV5CaptureMeta("@luna", null)).toBe("@luna");
    expect(formatHomeV5CaptureMeta("luna", "  ")).toBe("@luna");
  });

  it("splits trending entries into spotlight and covers", () => {
    const items = [1, 2, 3, 4, 5];
    expect(pickHomeV5Trending(items, 1, 3)).toEqual({
      featured: [1],
      covers: [2, 3, 4],
    });
    expect(pickHomeV5Trending(items, 1, 4)).toEqual({
      featured: [1],
      covers: [2, 3, 4, 5],
    });
    expect(pickHomeV5Trending(items, 0, 5)).toEqual({
      featured: [],
      covers: [1, 2, 3, 4, 5],
    });
    expect(pickHomeV5Trending(undefined, 1, 3)).toEqual({
      featured: [],
      covers: [],
    });
  });

  it("groups secondary captures into columns of up to two", () => {
    expect(chunkHomeV5CaptureColumns([])).toEqual([]);
    expect(chunkHomeV5CaptureColumns([1])).toEqual([[1]]);
    expect(chunkHomeV5CaptureColumns([1, 2])).toEqual([[1, 2]]);
    expect(chunkHomeV5CaptureColumns([1, 2, 3])).toEqual([[1, 2], [3]]);
    expect(chunkHomeV5CaptureColumns([1, 2, 3, 4])).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(chunkHomeV5CaptureColumns([1, 2, 3, 4, 5, 6])).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
  });
});
