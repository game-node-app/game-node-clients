// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  computeTasteDna,
  gameToPickInput,
  getGenreChips,
  getPickStatus,
  searchGameToPickInput,
  toOnboardingLibraryStatus,
  TASTE_DNA_MIN_PICKS,
} from "../../../../../packages/ui/src/components/onboarding/games/util";

function pick(genres: string[]) {
  return { genres };
}

describe("computeTasteDna", () => {
  it("stays hidden below the minimum number of picks", () => {
    const picks = Array.from({ length: TASTE_DNA_MIN_PICKS - 1 }, () =>
      pick(["RPG"]),
    );

    expect(computeTasteDna(picks)).toEqual([]);
  });

  it("turns the real genres of the picks into percentages that sum to 100", () => {
    const dna = computeTasteDna([
      pick(["RPG"]),
      pick(["RPG"]),
      pick(["Indie"]),
    ]);

    expect(dna.map((entry) => entry.genre)).toEqual(["RPG", "Indie"]);
    expect(dna.reduce((sum, entry) => sum + entry.percent, 0)).toBe(100);
    expect(dna[0].percent).toBe(67);
    expect(dna[1].percent).toBe(33);
  });

  it("splits equally when every pick has its own genre", () => {
    const dna = computeTasteDna([
      pick(["RPG"]),
      pick(["Indie"]),
      pick(["Action"]),
      pick(["Horror"]),
    ]);

    expect(dna.every((entry) => entry.percent === 25)).toBe(true);
  });

  it("counts a game once per genre, even if the list repeats it", () => {
    const dna = computeTasteDna([
      pick(["RPG", "RPG"]),
      pick(["RPG"]),
      pick(["Indie"]),
    ]);

    expect(dna.reduce((sum, entry) => sum + entry.percent, 0)).toBe(100);
    expect(dna[0]).toEqual({ genre: "RPG", percent: 67 });
  });

  it("hides itself when the picks have no genres at all", () => {
    expect(computeTasteDna([pick([]), pick([]), pick([])])).toEqual([]);
  });
});

describe("getGenreChips", () => {
  it("orders genres by how many offered games have them", () => {
    const chips = getGenreChips([
      ["RPG"],
      ["RPG", "Indie"],
      ["Indie"],
      ["Action"],
    ]);

    expect(chips).toEqual([
      { genre: "Indie", count: 2 },
      { genre: "RPG", count: 2 },
      { genre: "Action", count: 1 },
    ]);
  });

  it("respects the limit and ignores empty names", () => {
    expect(getGenreChips([["RPG"], ["Indie"], ["Action"]], 2)).toHaveLength(2);
    expect(getGenreChips([[""], ["RPG"]])).toEqual([
      { genre: "RPG", count: 1 },
    ]);
  });
});

describe("pick inputs", () => {
  it("sizes a search cover for the shelf instead of keeping t_thumb", () => {
    const input = searchGameToPickInput({
      id: 42,
      name: "Hollow Knight",
      source: "manticore",
      coverUrl: "//images.igdb.com/igdb/image/upload/t_thumb/co1rgi.jpg",
      genresNames: "Indie, Metroidvania",
    });

    expect(input.coverUrl).toBe(
      "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co1rgi.jpg",
    );
    expect(input.genres).toEqual(["Indie", "Metroidvania"]);
    expect(input.heroUrl).toBeNull();
  });

  it("uses the first artwork of a repository game as the hero", () => {
    const game = {
      id: 7,
      name: "Elden Ring",
      source: "MYSQL",
      cover: { url: "https://images.igdb.com/igdb/image/upload/t_thumb/a.jpg" },
      artworks: [
        { url: "https://images.igdb.com/igdb/image/upload/t_thumb/b.jpg" },
      ],
      genres: [{ name: "RPG" }],
    };

    const input = gameToPickInput(
      game as unknown as Parameters<typeof gameToPickInput>[0],
    );

    expect(input.heroUrl).toBe(
      "https://images.igdb.com/igdb/image/upload/t_screenshot_huge/b.jpg",
    );
    expect(input.coverUrl).toContain("t_cover_big_2x");
    expect(input.genres).toEqual(["RPG"]);
  });
});

describe("library statuses", () => {
  it("accepts only the statuses the flow knows", () => {
    expect(toOnboardingLibraryStatus("dropped")).toBe("dropped");
    expect(toOnboardingLibraryStatus("finished")).toBe("finished");
    expect(toOnboardingLibraryStatus("unknown")).toBeNull();
  });

  it("shows the library status while a pick is unconfirmed", () => {
    expect(
      getPickStatus({
        status: "planned",
        isStatusConfirmed: false,
        existing: { status: "ongoing", isFavorite: false },
      }),
    ).toBe("ongoing");
    expect(
      getPickStatus({
        status: "finished",
        isStatusConfirmed: true,
        existing: { status: "ongoing", isFavorite: false },
      }),
    ).toBe("finished");
  });
});
