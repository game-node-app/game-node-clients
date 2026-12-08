// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { Game, GameRelatedGamesResponseDto } from "@repo/wrapper/server";
import { buildGameCategoryFilters } from "../../../../../packages/ui/src/components/game/search/search-bar/utils";
import { EGameCategory } from "../../../../../packages/ui/src/components/game/util/types";
import { getRelatedGamesForRelations } from "../../../../../packages/ui/src/components/game/info/overview/getRelatedGamesForRelations";

const emptyRelated = (): GameRelatedGamesResponseDto => ({
  similarGames: [],
  dlcs: [],
  dlcOf: [],
  expansions: [],
  expansionOf: [],
  expandedGames: [],
  expandedGameOf: [],
  remakes: [],
  remakeOf: [],
  remasters: [],
  remasterOf: [],
});

describe("expanded games support", () => {
  it("includes ExpandedGame in default search categories without duplicating it for extra content", () => {
    const defaults = buildGameCategoryFilters({
      includeDlcs: false,
      includeExtraContent: false,
    });
    expect(defaults).toContain(EGameCategory.ExpandedGame);

    const withExtra = buildGameCategoryFilters({
      includeDlcs: true,
      includeExtraContent: true,
    });
    expect(
      withExtra.filter((category) => category === EGameCategory.ExpandedGame),
    ).toHaveLength(1);
  });

  it("merges expandedGames with the other versions without duplicates, in both directions", () => {
    const expanded = {
      id: 106850,
      name: "Ketsui Deathtiny: Kizuna Jigoku Tachi",
    } as Game;
    const original = {
      id: 7035,
      name: "Ketsui: Kizuna Jigoku-tachi",
    } as Game;

    const forward = getRelatedGamesForRelations(
      {
        ...emptyRelated(),
        remasters: [expanded],
        expandedGames: [expanded],
      },
      ["remasters", "remakes", "expandedGames"],
    );
    expect(forward.map((game) => game.id)).toEqual([expanded.id]);

    const backward = getRelatedGamesForRelations(
      { ...emptyRelated(), expandedGameOf: [original] },
      "expandedGameOf",
    );
    expect(backward.map((game) => game.id)).toEqual([original.id]);
  });
});
