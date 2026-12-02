// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Game,
  GameRelatedGamesResponseDto,
  GameRepositoryService,
} from "@repo/wrapper/server";
import { buildGameCategoryFilters } from "../../../../../packages/ui/src/components/game/search/search-bar/utils";
import { EGameCategory } from "../../../../../packages/ui/src/components/game/util/types";
import { GameRelatedGamesCarousel } from "../../../../../packages/ui/src/components/game/info/GameRelatedGamesCarousel";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/game/info/carousel/GameInfoCarousel",
  () => ({
    GameInfoCarousel: ({ games }: { games: Game[] }) => (
      <ul>
        {games.map((game) => (
          <li key={game.id}>{game.name}</li>
        ))}
      </ul>
    ),
  }),
);

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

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

const renderCarousel = (
  props: React.ComponentProps<typeof GameRelatedGamesCarousel>,
) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <UIProvider
        hooks={{
          useRouter: () => ({
            pathname: "",
            back: () => {},
            push: async () => {},
            query: new URLSearchParams(),
          }),
        }}
      >
        <MantineProvider>
          <GameRelatedGamesCarousel {...props} />
        </MantineProvider>
      </UIProvider>
    </QueryClientProvider>,
  );
};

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

  it("loads and renders expandedGames and expandedGameOf from the /related endpoint without duplicates", async () => {
    const expanded = {
      id: 106850,
      name: "Ketsui Deathtiny: Kizuna Jigoku Tachi",
    } as Game;
    const original = {
      id: 7035,
      name: "Ketsui: Kizuna Jigoku-tachi",
    } as Game;

    const spy = vi
      .spyOn(GameRepositoryService, "gameRepositoryControllerGetRelatedGamesV1")
      .mockImplementation(
        (id) =>
          Promise.resolve(
            id === 7035
              ? {
                  ...emptyRelated(),
                  remasters: [expanded],
                  expandedGames: [expanded],
                }
              : {
                  ...emptyRelated(),
                  expandedGameOf: [original],
                },
          ) as never,
      );

    renderCarousel({
      title: "Other versions of this game",
      gameId: 7035,
      relationProperty: ["remasters", "remakes", "expandedGames"],
    });

    const matches = await screen.findAllByText(expanded.name);
    expect(matches).toHaveLength(1);
    expect(spy).toHaveBeenCalledWith(7035);

    cleanup();

    renderCarousel({
      title: "Expanded version of",
      gameId: 106850,
      relationProperty: "expandedGameOf",
    });

    expect(await screen.findByText(original.name)).toBeTruthy();
    expect(spy).toHaveBeenCalledWith(106850);
  });
});
